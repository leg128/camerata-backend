import { Request, Response } from "express";
import multer from "multer";
import { prisma } from "../lib/prisma";
import { v4 as uuidv4 } from "uuid";
import { signQrPayload, encodeQr } from "../lib/crypto";
import { storage, keyFor, safeName } from "../lib/storage";
import { createSaleSchema } from "../schemas/sale";
import { audit } from "../middleware/audit";
import { AuthRequest } from "../middleware/auth";
import { generateSalePdf } from "../services/pdf.service";

export const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

export async function createSale(req: AuthRequest, res: Response) {
  const parsed = createSaleSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Error de validación", details: parsed.error.flatten() });

  const data = parsed.data;
  const event = await prisma.event.findUnique({ where: { id: data.eventId } });
  if (!event || event.status !== "ACTIVE") return res.status(400).json({ error: "Evento no activo" });

  // capacity check
  if (event.capacity) {
    const sold = await prisma.ticket.count({ where: { eventId: event.id } });
    if (sold + data.quantity > event.capacity) return res.status(400).json({ error: "Cupo insuficiente" });
  }

  // proof upload
  let proofUrl: string | undefined;
  const file = (req as any).file;
  if (file) {
    const key = keyFor("proofs", uuidv4(), safeName(file.originalname));
    proofUrl = await storage.save(file.buffer, key, file.mimetype);
  }

  const sale = await prisma.sale.create({
    data: {
      eventId: data.eventId,
      sellerId: req.user!.id,
      buyerName: data.buyerName,
      buyerDni: data.buyerDni || null,
      buyerEmail: data.buyerEmail || null,
      buyerPhone: data.buyerPhone || null,
      sector: data.sector || null,
      row: data.row || null,
      seat: data.seat || null,
      quantity: data.quantity,
      transferProofUrl: proofUrl || null,
    },
  });

  // create tickets
  const tickets = [];
  for (let i = 0; i < data.quantity; i++) {
    const ticketId = uuidv4();
    const code = uuidv4();
    const signature = signQrPayload(code, ticketId, event.id);
    const t = await prisma.ticket.create({
      data: { id: ticketId, saleId: sale.id, eventId: event.id, code, signature, status: "VALIDO" },
    });
    tickets.push({ ...t, qrPayload: encodeQr(code, signature) });
  }

  await audit(req, "CREATE_SALE", "Sale", sale.id, { eventId: event.id, quantity: data.quantity, proof: !!proofUrl });

  res.status(201).json({ sale, tickets, pdfUrl: `/api/v1/sales/${sale.id}/pdf` });
}

export async function listSales(req: AuthRequest, res: Response) {
  const where: any = {};
  if (req.user?.role === "VENDEDOR") where.sellerId = req.user.id;
  if (req.query.eventId) where.eventId = String(req.query.eventId);
  if (req.query.status) where.status = String(req.query.status);
  const sales = await prisma.sale.findMany({
    where,
    include: { event: true, seller: { select: { id: true, name: true, email: true } }, tickets: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  res.json(sales);
}

export async function getSale(req: AuthRequest, res: Response) {
  const sale = await prisma.sale.findUnique({
    where: { id: String(req.params.id) },
    include: { event: true, seller: { select: { id: true, name: true, email: true } }, tickets: true },
  });
  if (!sale) return res.status(404).json({ error: "Venta no encontrada" });
  if (req.user?.role === "VENDEDOR" && sale.sellerId !== req.user.id) return res.status(403).json({ error: "Acceso denegado" });
  res.json(sale);
}

export async function salePdf(req: AuthRequest, res: Response) {
  const sale = await prisma.sale.findUnique({
    where: { id: String(req.params.id) },
    include: { event: true, seller: true, tickets: true },
  });
  if (!sale) return res.status(404).json({ error: "Venta no encontrada" });
  if (req.user?.role === "VENDEDOR" && sale.sellerId !== req.user.id) return res.status(403).json({ error: "Acceso denegado" });

  const pdfBuffer = await generateSalePdf(sale);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="ticket-${sale.id}.pdf"`);
  res.send(pdfBuffer);
}

export async function revokeTicket(req: AuthRequest, res: Response) {
  const t = await prisma.ticket.update({ where: { id: String(req.params.id) }, data: { status: "ANULADO" } });
  await audit(req, "REVOKE_TICKET", "Ticket", t.id);
  res.json(t);
}
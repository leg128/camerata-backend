import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { decodeQr, verifyQrSignature } from "../lib/crypto";
import { scanSchema } from "../schemas/gate";
import { validate } from "../middleware/validate";
import { audit } from "../middleware/audit";
import { AuthRequest } from "../middleware/auth";

export async function scanHandler(req: AuthRequest, res: Response) {
  const { qrPayload, deviceId } = req.body;
  const decoded = decodeQr(qrPayload);
  if (!decoded) return res.json({ result: "QR_INVALIDO" });

  const ticket = await prisma.ticket.findUnique({ where: { code: decoded.code }, include: { event: true, sale: true } });
  if (!ticket) return res.json({ result: "QR_INVALIDO" });

  const sigOk = verifyQrSignature(ticket.code, ticket.id, ticket.eventId, decoded.signature);
  if (!sigOk) return res.json({ result: "QR_INVALIDO" });

  // event active?
  if (ticket.event.status !== "ACTIVE") {
    await audit(req, "SCAN_REJECTED", "Ticket", ticket.id, { reason: "EVENT_NOT_ACTIVE" });
    return res.json({ result: "EVENTO_NO_ACTIVO", ticket: { id: ticket.id, eventName: ticket.event.name } });
  }

  if (ticket.status === "ANULADO") {
    await audit(req, "SCAN_REJECTED", "Ticket", ticket.id, { reason: "REVOKED" });
    return res.json({ result: "QR_INVALIDO", reason: "ANULADO" });
  }

  if (ticket.status === "USADO") {
    await audit(req, "SCAN_DUPLICATE", "Ticket", ticket.id);
    return res.json({
      result: "YA_UTILIZADO",
      usedAt: ticket.usedAt,
      scannedByUserId: ticket.scannedByUserId,
      ticket: { id: ticket.id, eventName: ticket.event.name, buyerName: ticket.sale.buyerName },
    });
  }

  // atomic update
  const updated = await prisma.$transaction(async (tx) => {
    const r = await tx.ticket.updateMany({
      where: { id: ticket.id, status: "VALIDO" },
      data: { status: "USADO", usedAt: new Date(), scannedByUserId: req.user!.id, scannedDeviceId: deviceId || null },
    });
    if (r.count !== 1) return null;
    return tx.ticket.findUnique({ where: { id: ticket.id }, include: { event: true, sale: true } });
  });

  if (!updated) {
    // race: re-fetch
    const t2 = await prisma.ticket.findUnique({ where: { id: ticket.id } });
    if (t2?.status === "USADO") {
      return res.json({ result: "YA_UTILIZADO", usedAt: t2.usedAt, scannedByUserId: t2.scannedByUserId });
    }
    return res.json({ result: "QR_INVALIDO" });
  }

  await audit(req, "SCAN_OK", "Ticket", ticket.id, { deviceId });
  res.json({
    result: "ACCESO_PERMITIDO",
    ticket: { id: updated.id, eventName: updated.event.name, buyerName: updated.sale.buyerName },
    usedAt: updated.usedAt,
  });
}
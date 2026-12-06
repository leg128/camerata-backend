import { Request, Response } from "express";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "../lib/prisma";
import { audit } from "../middleware/audit";
import { AuthRequest } from "../middleware/auth";
import { storage, keyFor, safeName } from "../lib/storage";

export const eventUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

export async function listEvents(req: AuthRequest, res: Response) {
  const status = req.query.status ? String(req.query.status) : undefined;
  const where: any = {};
  if (req.user?.role !== "ADMIN") where.status = "ACTIVE";
  else if (status) where.status = status;
  const events = await prisma.event.findMany({ where, orderBy: { eventDate: "asc" } });
  res.json(events);
}

export async function getEvent(req: Request, res: Response) {
  const ev = await prisma.event.findUnique({ where: { id: String(req.params.id) } });
  if (!ev) return res.status(404).json({ error: "Evento no encontrado" });
  res.json(ev);
}

async function saveImage(req: Request, fallback?: string): Promise<string | null> {
  const file = (req as any).file;
  if (file) {
    const key = keyFor("events", uuidv4(), safeName(file.originalname));
    return await storage.save(file.buffer, key, file.mimetype);
  }
  return fallback || null;
}

export async function createEvent(req: AuthRequest, res: Response) {
  const data = req.body;
  const imageUrl = await saveImage(req, data.imageUrl);
  const ev = await prisma.event.create({
    data: {
      name: data.name,
      description: data.description || null,
      eventDate: new Date(data.eventDate),
      price: Number(data.price),
      imageUrl,
      capacity: data.capacity ? Number(data.capacity) : null,
      status: data.status || "ACTIVE",
      templateQrX: data.templateQrX !== undefined ? Number(data.templateQrX) : null,
      templateQrY: data.templateQrY !== undefined ? Number(data.templateQrY) : null,
      templateQrSize: data.templateQrSize !== undefined ? Number(data.templateQrSize) : null,
    },
  });
  await audit(req, "CREATE_EVENT", "Event", ev.id, { name: ev.name, hasImage: !!imageUrl });
  res.status(201).json(ev);
}

export async function updateEvent(req: AuthRequest, res: Response) {
  const data = req.body;
  const file = (req as any).file;
  let imageUrl: string | null | undefined = undefined;
  if (file) {
    const key = keyFor("events", uuidv4(), safeName(file.originalname));
    imageUrl = await storage.save(file.buffer, key, file.mimetype);
  } else if (data.imageUrl !== undefined) {
    imageUrl = data.imageUrl || null;
  }
  const ev = await prisma.event.update({
    where: { id: String(req.params.id) },
    data: {
      name: data.name,
      description: data.description,
      eventDate: data.eventDate ? new Date(data.eventDate) : undefined,
      price: data.price !== undefined ? Number(data.price) : undefined,
      imageUrl,
      capacity: data.capacity !== undefined ? (data.capacity ? Number(data.capacity) : null) : undefined,
      status: data.status,
      templateQrX: data.templateQrX !== undefined ? Number(data.templateQrX) : undefined,
      templateQrY: data.templateQrY !== undefined ? Number(data.templateQrY) : undefined,
      templateQrSize: data.templateQrSize !== undefined ? Number(data.templateQrSize) : undefined,
    },
  });
  await audit(req, "UPDATE_EVENT", "Event", ev.id, { ...data, hasImage: !!file });
  res.json(ev);
}

export async function cancelEvent(req: AuthRequest, res: Response) {
  const ev = await prisma.event.update({ where: { id: String(req.params.id) }, data: { status: "CANCELLED" } });
  await audit(req, "CANCEL_EVENT", "Event", ev.id);
  res.json(ev);
}

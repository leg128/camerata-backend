import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { hashPassword } from "../lib/crypto";
import { createUserSchema, updateUserSchema, resetPasswordSchema } from "../schemas/user";
import { validate } from "../middleware/validate";
import { audit } from "../middleware/audit";
import { AuthRequest } from "../middleware/auth";

export async function listUsers(req: AuthRequest, res: Response) {
  const role = req.query.role ? String(req.query.role) : undefined;
  const where: any = {};
  if (role) where.role = role;
  const users = await prisma.user.findMany({
    where,
    select: { id: true, email: true, name: true, role: true, active: true, createdAt: true, updatedAt: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(users);
}

export async function createUser(req: Request, res: Response) {
  const data = req.body;
  const exists = await prisma.user.findUnique({ where: { email: data.email } });
  if (exists) return res.status(409).json({ error: "El email ya está en uso" });
  const passwordHash = await hashPassword(data.password);
  const user = await prisma.user.create({
    data: { email: data.email, name: data.name, role: data.role, active: data.active ?? true, passwordHash },
    select: { id: true, email: true, name: true, role: true, active: true, createdAt: true },
  });
  await audit(req as any, "CREATE_USER", "User", user.id, { email: user.email, role: user.role });
  res.status(201).json(user);
}

export async function updateUser(req: AuthRequest, res: Response) {
  const id = String(req.params.id);
  const data = req.body;
  const user = await prisma.user.update({
    where: { id },
    data: { name: data.name, active: data.active, role: data.role },
    select: { id: true, email: true, name: true, role: true, active: true, updatedAt: true },
  });
  await audit(req, "UPDATE_USER", "User", id, data);
  res.json(user);
}

export async function resetPassword(req: AuthRequest, res: Response) {
  const id = String(req.params.id);
  const { password } = req.body;
  const passwordHash = await hashPassword(password);
  await prisma.user.update({ where: { id }, data: { passwordHash } });
  await audit(req, "RESET_PASSWORD", "User", id);
  res.status(204).send();
}
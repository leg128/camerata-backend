import { z } from "zod";

export const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  password: z.string().min(6),
  role: z.enum(["ADMIN", "VENDEDOR", "PUERTA"]),
  active: z.boolean().optional(),
});

export const updateUserSchema = z.object({
  name: z.string().min(2).optional(),
  active: z.boolean().optional(),
  role: z.enum(["ADMIN", "VENDEDOR", "PUERTA"]).optional(),
});

export const resetPasswordSchema = z.object({
  password: z.string().min(6),
});
import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().min(1).optional(),
  username: z.string().min(1).optional(),
  password: z.string().min(6),
  appType: z.enum(["dashboard", "vendor", "door"]),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

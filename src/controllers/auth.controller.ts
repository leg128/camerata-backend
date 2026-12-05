import { Request, Response } from "express";
import { loginSchema, refreshSchema } from "../schemas/auth";
import { login, refresh, logout } from "../services/auth.service";
import { audit } from "../middleware/audit";
import { AuthRequest } from "../middleware/auth";

export async function loginHandler(req: Request, res: Response) {
  const { email, username, password, appType } = req.body;
  const result = await login(username || email, password, appType);
  await audit(req as any, "LOGIN", "User", result.user.id, { appType });
  res.json(result);
}

export async function refreshHandler(req: Request, res: Response) {
  const { refreshToken } = req.body;
  const result = await refresh(refreshToken);
  res.json(result);
}

export async function logoutHandler(req: AuthRequest, res: Response) {
  // token may be provided in body
  const rt = (req.body as any)?.refreshToken;
  await logout(rt);
  res.status(204).send();
}
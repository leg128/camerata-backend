import { prisma } from "../lib/prisma";
import { comparePassword, hashPassword, sha256 } from "../lib/crypto";
import { signAccessToken, signRefreshToken, JwtPayload } from "../lib/jwt";
import { env } from "../config/env";

const APP_ROLE_MAP: Record<string, string[]> = {
  dashboard: ["ADMIN"],
  vendor: ["VENDEDOR", "ADMIN"],
  door: ["PUERTA", "ADMIN"],
};

export async function login(identifier: string, password: string, appType: string) {
  // "admin" es el usuario shortcut del panel y de las apps
  const key = identifier === "admin" ? env.seedAdminEmail : identifier;
  // Acepta email o nombre de usuario
  const user = await prisma.user.findFirst({
    where: { OR: [{ email: key }, { name: key }] },
  });
  if (!user || !user.active) throw Object.assign(new Error("Credenciales inválidas"), { status: 401 });
  const ok = await comparePassword(password, user.passwordHash);
  if (!ok) throw Object.assign(new Error("Credenciales inválidas"), { status: 401 });

  const allowed = APP_ROLE_MAP[appType] || [];
  if (!allowed.includes(user.role)) {
    throw Object.assign(new Error("Rol no permitido para esta aplicación"), { status: 403 });
  }

  const payload: JwtPayload = { sub: user.id, role: user.role, email: user.email };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: sha256(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return { accessToken, refreshToken, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
}

export async function refresh(refreshToken: string) {
  const { verifyRefreshToken } = await import("../lib/jwt");
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw Object.assign(new Error("Token de actualización inválido"), { status: 401 });
  }
  const hash = sha256(refreshToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hash } });
  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw Object.assign(new Error("Token de actualización revocado o expirado"), { status: 401 });
  }
  // rotate
  await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || !user.active) throw Object.assign(new Error("Usuario inactivo"), { status: 401 });
  const newPayload: JwtPayload = { sub: user.id, role: user.role, email: user.email };
  const newAccess = signAccessToken(newPayload);
  const newRefresh = signRefreshToken(newPayload);
  await prisma.refreshToken.create({
    data: { userId: user.id, tokenHash: sha256(newRefresh), expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
  });
  return { accessToken: newAccess, refreshToken: newRefresh };
}

export async function logout(refreshToken?: string) {
  if (!refreshToken) return;
  await prisma.refreshToken.updateMany({ where: { tokenHash: sha256(refreshToken) }, data: { revokedAt: new Date() } });
}

export { hashPassword };
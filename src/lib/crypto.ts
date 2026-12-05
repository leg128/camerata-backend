import crypto from "crypto";
import { env } from "../config/env";

export function hmacSign(payload: string): string {
  return crypto.createHmac("sha256", env.qrHmacSecret).update(payload).digest("hex");
}

export function signQrPayload(code: string, ticketId: string, eventId: string): string {
  const payload = `${code}.${ticketId}.${eventId}`;
  return hmacSign(payload);
}

export function verifyQrSignature(code: string, ticketId: string, eventId: string, signature: string): boolean {
  const expected = signQrPayload(code, ticketId, eventId);
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

// encode/decode qr string: code.signature (base64url not needed; use hex)
export function encodeQr(code: string, signature: string): string {
  return `${code}.${signature}`;
}

export function decodeQr(raw: string): { code: string; signature: string } | null {
  const parts = raw.split(".");
  if (parts.length !== 2) return null;
  return { code: parts[0], signature: parts[1] };
}

export async function hashPassword(pw: string): Promise<string> {
  const bcrypt = await import("bcryptjs");
  return bcrypt.hash(pw, 12);
}

export async function comparePassword(pw: string, hash: string): Promise<boolean> {
  const bcrypt = await import("bcryptjs");
  return bcrypt.compare(pw, hash);
}

export function sha256(s: string): string {
  return crypto.createHash("sha256").update(s).digest("hex");
}
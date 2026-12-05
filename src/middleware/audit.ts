import { Request } from "express";
import { prisma } from "../lib/prisma";

export async function audit(req: Request & { user?: any }, action: string, entity: string, entityId?: string, metadata?: any) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: req.user?.id || null,
        action,
        entity,
        entityId: entityId || null,
        metadata: metadata ? JSON.stringify(metadata) : null,
        ip: (req.headers["x-forwarded-for"] as string) || req.ip || null,
        userAgent: req.headers["user-agent"] || null,
        deviceId: req.user?.deviceId || req.headers["x-device-id"] as string || null,
      },
    });
  } catch (e) {
    console.error("audit error", e);
  }
}
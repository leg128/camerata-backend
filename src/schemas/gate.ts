import { z } from "zod";

export const scanSchema = z.object({
  qrPayload: z.string().min(5),
  deviceId: z.string().optional(),
});
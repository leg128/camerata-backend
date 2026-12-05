import { z } from "zod";

export const createSaleSchema = z.object({
  eventId: z.string().uuid(),
  buyerName: z.string().min(2),
  buyerDni: z.string().optional().or(z.literal("")),
  buyerEmail: z.string().email().optional().or(z.literal("")),
  buyerPhone: z.string().optional().or(z.literal("")),
  sector: z.string().optional().or(z.literal("")),
  row: z.string().optional().or(z.literal("")),
  seat: z.string().optional().or(z.literal("")),
  quantity: z.coerce.number().int().positive().default(1),
});

import { z } from "zod";

export const createEventSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional().or(z.literal("")),
  eventDate: z.string().datetime(),
  price: z.coerce.number().nonnegative(),
  imageUrl: z.string().optional().or(z.literal("")),
  capacity: z.coerce.number().int().positive().optional(),
  status: z.enum(["ACTIVE", "CANCELLED", "FINISHED"]).optional(),
  templateQrX: z.coerce.number().int().nonnegative().optional(),
  templateQrY: z.coerce.number().int().nonnegative().optional(),
  templateQrSize: z.coerce.number().int().positive().optional(),
});

export const updateEventSchema = createEventSchema.partial();

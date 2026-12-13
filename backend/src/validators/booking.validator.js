import { z } from "zod";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const bookingSchema = z.object({
  body: z.object({
    tickets: z.number().int().min(1),
  }).strict(),
  query: z.any().optional(),
  params: z.object({ id: objectId }),
});

export const bookingIdSchema = z.object({
  body: z.any().optional(),
  query: z.any().optional(),
  params: z.object({ id: objectId }),
});

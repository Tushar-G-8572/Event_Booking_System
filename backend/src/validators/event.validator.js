import { z } from "zod";
import { CATEGORIES } from "../constants/index.js";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/);
const futureDate = z.union([z.string(), z.date()]).transform((value, ctx) => {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    ctx.addIssue({ code: "custom", message: "Invalid event date and time" });
    return z.NEVER;
  }
  if (date <= new Date()) {
    ctx.addIssue({ code: "custom", message: "Event date must be in the future" });
    return z.NEVER;
  }
  return date;
});

export const createEventSchema = z.object({
  body: z.object({
    eventCode: z.string().trim().min(1),
    name: z.string().trim().min(1),
    venue: z.string().trim().min(1),
    category: z.enum(CATEGORIES),
    dateTime: futureDate,
    ticketPrice: z.number().finite().min(0),
    seatsAvailable: z.number().int().min(0),
  }).strict(),
  query: z.any().optional(),
  params: z.any().optional(),
});

export const updateEventSchema = z.object({
  body: z.object({
    eventCode: z.string().trim().min(1).optional(),
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.enum(CATEGORIES).optional(),
    dateTime: futureDate.optional(),
    ticketPrice: z.number().finite().min(0).optional(),
  }).refine((body) => Object.keys(body).length > 0, {
    message: "At least one field is required",
  }).strict(),
  query: z.any().optional(),
  params: z.object({ id: objectId }),
});

export const eventIdSchema = z.object({
  body: z.any().optional(),
  query: z.any().optional(),
  params: z.object({ id: objectId }),
});

export const addSeatsSchema = z.object({
  body: z.object({
    seats: z.number().int().min(1),
  }).strict(),
  query: z.any().optional(),
  params: z.object({ id: objectId }),
});

export const listEventsSchema = z.object({
  body: z.any().optional(),
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }).passthrough(),
  params: z.any().optional(),
});

export const searchEventsSchema = z.object({
  body: z.any().optional(),
  query: z.object({
    name: z.string().trim().max(100).optional(),
    venue: z.string().trim().max(100).optional(),
    category: z.string().trim().optional(),
    from: z.string().trim().optional(),
    to: z.string().trim().optional(),
    dateFrom: z.string().trim().optional(),
    dateTo: z.string().trim().optional(),
    minPrice: z.coerce.number().finite().min(0).optional(),
    maxPrice: z.coerce.number().finite().min(0).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }).passthrough(),
  params: z.any().optional(),
});

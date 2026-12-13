import { z } from "zod";

export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(50),
    email: z.email().trim().toLowerCase(),
    password: z.string().min(8),
  }).passthrough(),
  query: z.any().optional(),
  params: z.any().optional(),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.email().trim().toLowerCase(),
    password: z.string().min(1),
  }),
  query: z.any().optional(),
  params: z.any().optional(),
});

import { z } from "zod";

export const reviewInputSchema = z.object({
  author: z.string().trim().min(2).max(60),
  title: z.string().trim().min(3).max(100),
  body: z.string().trim().min(10).max(2000),
  rating: z.number().int().min(1).max(5),
});

export const bookQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  genre: z.string().trim().max(60).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  sort: z.enum(["relevance", "title", "rating", "newest"]).default("relevance"),
});

export const mockConfigSchema = z
  .object({
    latencyMs: z.number().int().min(0).max(3000).optional(),
    failureMode: z.enum(["none", "server", "network"]).optional(),
  })
  .refine((value) => value.latencyMs !== undefined || value.failureMode !== undefined, {
    message: "At least one configuration field is required",
  });

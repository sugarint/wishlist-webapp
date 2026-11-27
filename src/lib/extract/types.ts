import { z } from "zod";

export const availabilitySchema = z.enum(["in_stock", "out_of_stock", "unknown"]);
export type Availability = z.infer<typeof availabilitySchema>;

/**
 * What a single extraction stage (JSON-LD, OpenGraph, title fallback) can
 * contribute. Every field is optional here — stages are merged by
 * `extractProduct` in index.ts, which also guarantees the final result
 * always has a non-empty `title`.
 */
export const extractedProductSchema = z.object({
  title: z.string().trim().min(1).optional(),
  brand: z.string().trim().min(1).optional(),
  image: z.string().trim().min(1).optional(),
  gtin: z
    .string()
    .trim()
    .regex(/^\d{6,14}$/)
    .optional(),
  price: z.number().positive().finite().optional(),
  originalPrice: z.number().positive().finite().optional(),
  currency: z
    .string()
    .trim()
    .length(3)
    .transform((s) => s.toUpperCase())
    .optional(),
  availability: availabilitySchema.optional(),
  siteName: z.string().trim().min(1).optional(),
});

export type ExtractedProductPartial = z.infer<typeof extractedProductSchema>;

/** The guaranteed shape returned by extractProduct(): title is always present. */
export type ExtractedProduct = ExtractedProductPartial & {
  title: string;
  onSale: boolean;
};

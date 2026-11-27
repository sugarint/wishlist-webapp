import { z } from "zod";

/** A single store offer found via SerpApi Google Shopping, normalized. */
export const discoveredOfferSchema = z.object({
  storeName: z.string().trim().min(1),
  url: z.string().trim().min(1),
  price: z.number().positive().finite().optional(),
  originalPrice: z.number().positive().finite().optional(),
  currency: z.string().length(3).optional(),
  onSale: z.boolean(),
  inStock: z.boolean().optional(),
});

export type DiscoveredOffer = z.infer<typeof discoveredOfferSchema>;

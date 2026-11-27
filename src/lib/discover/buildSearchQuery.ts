import type { ExtractedProduct } from "@/lib/extract";

/**
 * Builds the Google Shopping search query for a newly-added item.
 *
 * Found via real testing — all three of these actively broke matching
 * (Google Shopping returned wildly unrelated products — hardware store
 * items, car parts, random bras from other brands — not variations of
 * the same product):
 *
 * 1. A bare GTIN as the entire query (e.g. just "198310611099") doesn't
 *    work as a barcode lookup here at all; Google falls back to some
 *    generic/trending match instead.
 * 2. Prepending the brand when the title already starts with it (e.g.
 *    "SKIMS SKIMS Ultimate Teardrop…" from `${brand} ${title}` when the
 *    title is already "SKIMS Ultimate Teardrop…") visibly degrades
 *    match quality — repeating the first word seems to confuse it.
 * 3. A literal "|" in the title (common Shopify convention for
 *    "Name | Variant") — stripping it out measurably fixed matching.
 *
 * 4. An ALL-CAPS title (common: plenty of sites store the JSON-LD `name`
 *    in shouting case) also measurably breaks matching — the exact same
 *    query, differing only in case ("SKIMS ULTIMATE TEARDROP..." vs
 *    "SKIMS Ultimate Teardrop..."), returned totally unrelated bras from
 *    random brands in the former and correctly SKIMS-branded results in
 *    the latter. So this also title-cases a shouting-case title.
 *
 * What *does* work well: a clean, normal-case brand+title text query
 * with the GTIN appended as a supplementary token, e.g.
 * "SKIMS Ultimate Teardrop Push-Up Bra Clay 198310611099" — so that's
 * the shape this builds. Returns "" if there's truly nothing to search
 * with (title should always be non-empty per extractProduct, so this is
 * mostly a defensive fallback).
 */
export function buildSearchQuery(extracted: ExtractedProduct): string {
  const cleanTitle = normalizeCase(
    extracted.title.replace(/\|/g, " ").replace(/\s+/g, " ").trim(),
  );
  if (!cleanTitle) return "";

  const brand = extracted.brand?.trim();
  const titleAlreadyHasBrand = Boolean(
    brand && cleanTitle.toLowerCase().includes(brand.toLowerCase()),
  );

  const base = brand && !titleAlreadyHasBrand
    ? `${normalizeCase(brand)} ${cleanTitle}`
    : cleanTitle;
  const withGtin = extracted.gtin ? `${base} ${extracted.gtin}` : base;

  return withGtin.replace(/\s+/g, " ").trim();
}

/** Title-cases a shouting-case ("ALL CAPS") string; leaves anything else alone. */
function normalizeCase(text: string): string {
  const isShouting = text.length > 0 && text === text.toUpperCase() && text !== text.toLowerCase();
  if (!isShouting) return text;

  return text
    .split(" ")
    .map((word) => (word.length > 0 ? word[0] + word.slice(1).toLowerCase() : word))
    .join(" ");
}

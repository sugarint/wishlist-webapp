import "server-only";
import { parseShoppingResults } from "./parse";
import type { DiscoveredOffer } from "./types";

export { parseShoppingResults } from "./parse";
export type { DiscoveredOffer } from "./types";

const SERPAPI_TIMEOUT_MS = 10_000;

export class SerpApiError extends Error {}

/**
 * One SerpApi Google Shopping search, region-locked to the UK per the
 * spec. Returns up to 5 normalized offers (see parse.ts). Throws
 * SerpApiError on any network/response problem — callers
 * (discoverAdditionalStores) decide whether that should block anything
 * (it shouldn't: a failed search just means fewer stores get discovered,
 * same graceful-degradation approach as page extraction).
 */
export async function searchGoogleShopping(query: string): Promise<DiscoveredOffer[]> {
  const apiKey = process.env.SERPAPI_KEY;
  if (!apiKey) {
    throw new SerpApiError("SERPAPI_KEY is not configured");
  }

  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", "google_shopping");
  url.searchParams.set("q", query);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("gl", "uk");
  url.searchParams.set("hl", "en");
  url.searchParams.set("google_domain", "google.co.uk");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SERPAPI_TIMEOUT_MS);

  let json: unknown;
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new SerpApiError(`SerpApi request failed with status ${response.status}`);
    }
    json = await response.json();
  } catch (error) {
    if (error instanceof SerpApiError) throw error;
    throw new SerpApiError(
      error instanceof Error ? error.message : "SerpApi request failed",
    );
  } finally {
    clearTimeout(timeout);
  }

  return parseShoppingResults(json);
}

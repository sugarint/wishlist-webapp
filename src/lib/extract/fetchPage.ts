import "server-only";

// A realistic, current desktop Chrome UA. Some stores serve a stripped-down
// (or no) page to obvious bots/libraries, so pretending to be a normal
// browser noticeably improves extraction success.
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const FETCH_TIMEOUT_MS = 10_000;

export class FetchPageError extends Error {}

export interface FetchedPage {
  html: string;
  finalUrl: string;
}

/** Plain GET with a browser-like UA and a hard timeout. No JS execution. */
export async function fetchPage(url: string): Promise<FetchedPage> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": USER_AGENT,
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-GB,en;q=0.9",
      },
    });

    if (!response.ok) {
      throw new FetchPageError(`Request failed with status ${response.status}`);
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
      throw new FetchPageError(`Unexpected content-type: ${contentType || "unknown"}`);
    }

    const html = await response.text();
    return { html, finalUrl: response.url || url };
  } catch (error) {
    if (error instanceof FetchPageError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new FetchPageError("Timed out reading that page");
    }
    throw new FetchPageError(
      error instanceof Error ? error.message : "Failed to fetch page",
    );
  } finally {
    clearTimeout(timeout);
  }
}

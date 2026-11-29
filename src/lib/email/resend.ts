import "server-only";

export class EmailError extends Error {}

const RESEND_TIMEOUT_MS = 10_000;

/**
 * Sends one email via Resend's REST API directly (plain fetch, no SDK —
 * matches the rest of this project's "plain fetch over an extra
 * dependency" style). Throws EmailError on failure; callers decide
 * whether that should be fatal (the daily price-check job treats a
 * failed email as non-fatal — the alerts themselves are still saved and
 * show up in the in-app banner regardless).
 */
export async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new EmailError("RESEND_API_KEY is not configured");
  }

  // `||`, not `??`: an unset env var in .env.local is often an empty
  // string, not undefined, and `??` only falls back on null/undefined.
  const from = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), RESEND_TIMEOUT_MS);

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: input.to,
        subject: input.subject,
        html: input.html,
      }),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new EmailError(`Resend request failed with status ${response.status}: ${body}`);
    }
  } catch (error) {
    if (error instanceof EmailError) throw error;
    throw new EmailError(error instanceof Error ? error.message : "Failed to send email");
  } finally {
    clearTimeout(timeout);
  }
}

import { formatPrice } from "@/lib/format";

export interface DigestEntry {
  itemTitle: string;
  oldPrice: number | null;
  newPrice: number | null;
  currency: string | null;
  url: string;
}

export interface DigestEmail {
  subject: string;
  html: string;
}

/** One daily summary email, per the spec ("one daily summary of drops"). */
export function buildDigestEmail(entries: DigestEntry[]): DigestEmail {
  const subject =
    entries.length === 1 ? "1 price drop on your wishlist" : `${entries.length} price drops on your wishlist`;

  const rows = entries
    .map((entry) => {
      const priceText =
        entry.oldPrice != null && entry.newPrice != null
          ? `${formatPrice(entry.oldPrice, entry.currency)} → <strong>${formatPrice(entry.newPrice, entry.currency)}</strong>`
          : entry.newPrice != null
            ? `now <strong>${formatPrice(entry.newPrice, entry.currency)}</strong>`
            : "now on sale";

      return `<li><a href="${entry.url}">${escapeHtml(entry.itemTitle)}</a> — ${priceText}</li>`;
    })
    .join("");

  const html = `<p>${subject}:</p><ul>${rows}</ul>`;

  return { subject, html };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

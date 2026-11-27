import "server-only";
import { isIPv4, isIPv6 } from "node:net";
import { lookup } from "node:dns/promises";

export class UnsafeUrlError extends Error {}

/**
 * Validates that `rawUrl` is http(s) and does not resolve to a private,
 * loopback, link-local or otherwise non-public address, then returns the
 * parsed URL. Throws UnsafeUrlError otherwise.
 *
 * Known limitation: this only validates the URL we're about to fetch. If
 * that page then redirects elsewhere (fetch's `redirect: "follow"`), the
 * redirect target isn't re-validated hop-by-hop. Acceptable for a
 * personal/family-use app; revisit with a manual redirect loop if this
 * app is ever exposed more broadly.
 */
export async function assertPublicHttpUrl(rawUrl: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new UnsafeUrlError("That doesn't look like a valid URL.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new UnsafeUrlError("Only http:// and https:// links are supported.");
  }

  // Resolving via DNS (rather than just pattern-matching the hostname)
  // also catches literal IPs in the URL and hostnames like "localhost"
  // automatically, since they resolve to the addresses checked below.
  let addresses: string[];
  try {
    const records = await lookup(url.hostname, { all: true });
    addresses = records.map((r) => r.address);
  } catch {
    throw new UnsafeUrlError("Could not resolve that link's address.");
  }

  if (addresses.length === 0 || addresses.some(isPrivateOrReservedIp)) {
    throw new UnsafeUrlError(
      "That link points to a private or local network address.",
    );
  }

  return url;
}

function isPrivateOrReservedIp(ip: string): boolean {
  if (isIPv4(ip)) return isPrivateIpv4(ip);
  if (isIPv6(ip)) return isPrivateIpv6(ip);
  return true; // Unrecognised shape: fail closed.
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
  const [a, b, c] = parts;

  if (a === 0) return true; // "this network"
  if (a === 10) return true; // RFC1918
  if (a === 127) return true; // loopback
  if (a === 169 && b === 254) return true; // link-local
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
  if (a === 192 && b === 168) return true; // RFC1918
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT (RFC6598)
  if (a === 192 && b === 0 && c === 0) return true; // IETF protocol assignments
  if (a === 192 && b === 0 && c === 2) return true; // TEST-NET-1
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast (224-239) + reserved (240-255)

  return false;
}

function isPrivateIpv6(rawIp: string): boolean {
  const ip = rawIp.toLowerCase();

  if (ip === "::1" || ip === "::") return true; // loopback / unspecified
  if (/^fe[89ab][0-9a-f]:/.test(ip)) return true; // fe80::/10 link-local
  if (/^f[cd][0-9a-f]{2}:/.test(ip)) return true; // fc00::/7 unique local
  if (ip.startsWith("ff")) return true; // ff00::/8 multicast

  // IPv4-mapped / IPv4-translated addresses embed a real IPv4 address
  // that needs its own check.
  const mapped = ip.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped && ip.includes("::ffff:")) return isPrivateIpv4(mapped[1]);

  return false;
}

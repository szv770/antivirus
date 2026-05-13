import { lookup } from 'dns/promises';

// Allowed domains — only these can be fetched on behalf of tenants
const ALLOWED_DOMAINS = new Set([
  'www.chabad.org',
  'chabad.org',
  'www.hebcal.com',
  'hebcal.com',
  'feeds.feedburner.com',
  'rss.app',
  'www.yeshivaworld.com',
  'www.theyeshivaworld.com',
  'www.vosizneias.com',
  'matzav.com',
  'hamodia.com',
]);

// Private IP ranges as CIDR-like matchers
function isPrivateIp(ip: string): boolean {
  // Handle IPv4-mapped IPv6 addresses (e.g. ::ffff:10.0.0.1)
  if (ip.startsWith('::ffff:')) {
    return isPrivateIp(ip.slice(7));
  }

  // IPv6 loopback / link-local
  if (ip === '::1' || ip.startsWith('fe80:') || ip.startsWith('fc') || ip.startsWith('fd')) {
    return true;
  }

  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some(isNaN)) return false;

  const [a, b, c] = parts;

  return (
    a === 10 ||                          // 10.0.0.0/8
    (a === 172 && b >= 16 && b <= 31) || // 172.16.0.0/12
    (a === 192 && b === 168) ||          // 192.168.0.0/16
    a === 127 ||                         // 127.0.0.0/8 loopback
    (a === 169 && b === 254) ||          // 169.254.0.0/16 link-local
    (a === 0) ||                         // 0.0.0.0/8
    (a === 100 && b >= 64 && b <= 127)   // 100.64.0.0/10 CGNAT
  );
}

export async function safeFetch(url: string, options?: RequestInit): Promise<Response> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`SSRF: invalid URL: ${url}`);
  }

  if (parsed.protocol !== 'https:') {
    throw new Error(`SSRF: only HTTPS URLs are allowed, got: ${parsed.protocol}`);
  }

  const hostname = parsed.hostname.toLowerCase();

  if (!ALLOWED_DOMAINS.has(hostname)) {
    throw new Error(`SSRF: domain not in allowlist: ${hostname}`);
  }

  // DNS resolution check — block if resolved IP is private
  let addresses: { address: string }[];
  try {
    addresses = await lookup(hostname, { all: true });
  } catch {
    throw new Error(`SSRF: DNS lookup failed for: ${hostname}`);
  }

  for (const { address } of addresses) {
    if (isPrivateIp(address)) {
      throw new Error(`SSRF: resolved IP ${address} for ${hostname} is in a private range`);
    }
  }

  return fetch(url, options);
}

export { ALLOWED_DOMAINS };

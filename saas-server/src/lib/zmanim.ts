import { safeFetch } from './externalFetch.js';

export interface ZmanimData {
  candlelighting?: string;
  havdalah?: string;
  shacharit?: string;
  mincha?: string;
  maariv?: string;
  sunrise?: string;
  sunset?: string;
  chatzos?: string;
  raw: Record<string, unknown>;
}

interface CacheEntry {
  data: ZmanimData;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function getZmanim(lat: string, lng: string, date?: Date): Promise<ZmanimData> {
  const d = date ?? new Date();
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const day = d.getDate();

  const cacheKey = `${lat},${lng},${year}-${month}-${day}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const url =
    `https://www.chabad.org/tools/ajax/getCandleLightingTimes.asp` +
    `?loctype=3&lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}` +
    `&year=${year}&month=${month}&day=${day}`;

  let raw: Record<string, unknown> = {};
  try {
    const response = await safeFetch(url, {
      headers: { 'User-Agent': 'TachTach-SaaS/1.0' },
    });
    if (response.ok) {
      raw = (await response.json()) as Record<string, unknown>;
    }
  } catch (err) {
    console.error('[zmanim] fetch error:', err);
    // Return empty data rather than crashing
  }

  const data: ZmanimData = {
    candlelighting: extractTime(raw, ['CandleLighting', 'candlelighting', 'CandleTime']),
    havdalah: extractTime(raw, ['Havdalah', 'havdalah', 'HavdalahTime']),
    sunrise: extractTime(raw, ['Sunrise', 'sunrise', 'SunriseTime']),
    sunset: extractTime(raw, ['Sunset', 'sunset', 'SunsetTime']),
    chatzos: extractTime(raw, ['Chatzos', 'chatzos', 'ChatzosTime']),
    shacharit: extractTime(raw, ['Shacharit', 'shacharit']),
    mincha: extractTime(raw, ['Mincha', 'mincha']),
    maariv: extractTime(raw, ['Maariv', 'maariv']),
    raw,
  };

  cache.set(cacheKey, { data, expiresAt: Date.now() + CACHE_TTL_MS });
  return data;
}

function extractTime(obj: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim()) return val.trim();
  }
  return undefined;
}

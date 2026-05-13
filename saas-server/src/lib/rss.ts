import { XMLParser } from 'fast-xml-parser';
import { safeFetch } from './externalFetch.js';

export interface RssItem {
  title: string;
  link: string;
  description: string;
  pubDate: string;
}

interface CacheEntry {
  items: RssItem[];
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

export async function fetchRssFeed(url: string): Promise<RssItem[]> {
  const cached = cache.get(url);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.items;
  }

  try {
    const response = await safeFetch(url, {
      headers: { 'User-Agent': 'TachTach-SaaS/1.0' },
    });

    if (!response.ok) {
      console.warn(`[rss] non-OK response ${response.status} for ${url}`);
      return [];
    }

    const xml = await response.text();
    const items = parseRss(xml);

    cache.set(url, { items, expiresAt: Date.now() + CACHE_TTL_MS });
    return items;
  } catch (err) {
    console.error('[rss] fetch/parse error:', url, err);
    return [];
  }
}

function parseRss(xml: string): RssItem[] {
  try {
    const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });
    const parsed = parser.parse(xml) as Record<string, unknown>;

    // RSS 2.0
    const rssChannel = (parsed['rss'] as Record<string, unknown> | undefined)?.['channel'] as
      | Record<string, unknown>
      | undefined;
    if (rssChannel) {
      return extractItems(rssChannel['item']);
    }

    // Atom
    const feed = parsed['feed'] as Record<string, unknown> | undefined;
    if (feed) {
      return extractAtomItems(feed['entry']);
    }

    return [];
  } catch (err) {
    console.error('[rss] parse error:', err);
    return [];
  }
}

function extractItems(raw: unknown): RssItem[] {
  const arr = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return arr
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .slice(0, 20)
    .map((item) => ({
      title: str(item['title']),
      link: str(item['link']),
      description: stripHtml(str(item['description'])),
      pubDate: str(item['pubDate']),
    }));
}

function extractAtomItems(raw: unknown): RssItem[] {
  const arr = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return arr
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .slice(0, 20)
    .map((item) => {
      const linkEl = item['link'];
      let link = '';
      if (typeof linkEl === 'object' && linkEl !== null) {
        link = str((linkEl as Record<string, unknown>)['@_href']);
      } else {
        link = str(linkEl);
      }
      const content = item['content'] ?? item['summary'];
      return {
        title: str(item['title']),
        link,
        description: stripHtml(str(typeof content === 'object' ? (content as Record<string, unknown>)?.['#text'] : content)),
        pubDate: str(item['published'] ?? item['updated']),
      };
    });
}

function str(val: unknown): string {
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number') return String(val);
  return '';
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

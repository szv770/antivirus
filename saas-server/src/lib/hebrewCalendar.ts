import { HDate, HebrewCalendar, Locale, Event as HebcalEvent } from '@hebcal/core';
import { safeFetch } from './externalFetch.js';
import { XMLParser } from 'fast-xml-parser';

export interface HebrewDateInfo {
  hebrewDate: string;
  parsha: string;
  isShabbos: boolean;
}

export interface DailyStudy {
  hayomYom: string;
  tanyaYomi: string;
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const dateCache = new Map<string, CacheEntry<HebrewDateInfo>>();
const studyCache = new Map<string, CacheEntry<DailyStudy>>();
const STUDY_CACHE_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

export function getTodayHebrewDate(): HebrewDateInfo {
  const today = new Date();
  const todayKey = today.toDateString();

  const cached = dateCache.get(todayKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const hdate = new HDate(today);

  // Format the Hebrew date string
  const hebrewDate = hdate.render('en');

  // Get parsha for this week
  const dayOfWeek = today.getDay(); // 0 = Sunday
  const isShabbos = dayOfWeek === 6;

  // Find the upcoming/current Shabbos parsha
  let parshaStr = '';
  try {
    // Look at next few days to find Shabbat
    const events = HebrewCalendar.calendar({
      start: hdate,
      end: new HDate(hdate.abs() + 7),
      sedrot: true,
      noHolidays: true,
    });
    const parshaEvent = events.find((e: HebcalEvent) => e.getDesc().startsWith('Parashat'));
    if (parshaEvent) {
      parshaStr = parshaEvent.render('en');
    }
  } catch {
    parshaStr = '';
  }

  const result: HebrewDateInfo = {
    hebrewDate,
    parsha: parshaStr,
    isShabbos,
  };

  // Cache until midnight
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  dateCache.set(todayKey, { data: result, expiresAt: tomorrow.getTime() });
  return result;
}

export async function getDailyStudy(): Promise<DailyStudy> {
  const today = new Date().toDateString();
  const cached = studyCache.get(today);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const [hayomYom, tanyaYomi] = await Promise.all([
    fetchRssFirstItem('https://www.chabad.org/tools/rss/rss.asp?type=hayom'),
    fetchRssFirstItem('https://www.chabad.org/tools/rss/rss.asp?type=tanya'),
  ]);

  const result: DailyStudy = {
    hayomYom: hayomYom ?? '',
    tanyaYomi: tanyaYomi ?? '',
  };

  studyCache.set(today, { data: result, expiresAt: Date.now() + STUDY_CACHE_TTL_MS });
  return result;
}

async function fetchRssFirstItem(url: string): Promise<string | null> {
  try {
    const response = await safeFetch(url, {
      headers: { 'User-Agent': 'TachTach-SaaS/1.0' },
    });
    if (!response.ok) return null;

    const xml = await response.text();
    const parser = new XMLParser({ ignoreAttributes: false });
    const parsed = parser.parse(xml) as Record<string, unknown>;

    const channel = (parsed?.['rss'] as Record<string, unknown>)?.['channel'] as
      | Record<string, unknown>
      | undefined;
    if (!channel) return null;

    const items = channel['item'];
    const firstItem = Array.isArray(items) ? items[0] : items;
    if (!firstItem || typeof firstItem !== 'object') return null;

    const item = firstItem as Record<string, unknown>;
    const desc = item['description'] ?? item['title'];
    return typeof desc === 'string' ? stripHtml(desc) : null;
  } catch (err) {
    console.error('[hebrewCalendar] RSS fetch error:', url, err);
    return null;
  }
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
}

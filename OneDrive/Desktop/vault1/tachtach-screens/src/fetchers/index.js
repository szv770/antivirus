import { fetchZmanim, fetchHayomYom, fetchDailyStudyRSS, fetchDailyStudyHebrewRSS, fetchDailyQuote, fetchParshaTidbits, fetchTanyaExcerpt } from "./chabad.js";
import { fetchHebrewDate, fetchParsha, fetchOmer } from "./hebcal.js";
import { fetchDailyStudy, fetchRambamDetails } from "./sefaria.js";
import { fetchTorahCalc } from "./torahcalc.js";
import { readJSON, writeJSON } from "../server/storage.js";

const CACHE_FILE = "cache.json";

/**
 * Fetch all data sources in parallel, merge into cache, and persist.
 * On individual fetch failure, preserves existing cached value for that key.
 * @param {{ zip: string, locationId: string }} config
 * @returns {Promise<object>} merged cache object
 */
export async function fetchAll(config) {
  const { zip, locationId } = config;
  const now = new Date().toISOString();

  // Load existing cache so we can preserve values on partial failure
  const existing = (await readJSON(CACHE_FILE)) || {};

  // Fire all fetches in parallel
  const [
    zmanimResult,
    hayomYomResult,
    dailyStudyRSSResult,
    dailyStudyHebrewRSSResult,
    hebrewDateResult,
    parshaResult,
    omerResult,
    dailyStudyResult,
    torahCalcResult,
    dailyQuoteResult,
    parshaTidbitsResult,
    tanyaExcerptResult,
  ] = await Promise.allSettled([
    fetchZmanim(locationId),
    fetchHayomYom(),
    fetchDailyStudyRSS(),
    fetchDailyStudyHebrewRSS(),
    fetchHebrewDate(),
    fetchParsha(zip),
    fetchOmer(),
    fetchDailyStudy(),
    fetchTorahCalc(),
    fetchDailyQuote(),
    fetchParshaTidbits(),
    fetchTanyaExcerpt(),
  ]);

  const val = (result) => result.status === "fulfilled" ? result.value : null;

  const zmanim = val(zmanimResult);
  const hayomYom = val(hayomYomResult);
  const dailyStudyRSS = val(dailyStudyRSSResult);
  const dailyStudyHebrewRSS = val(dailyStudyHebrewRSSResult);
  const hebrewDate = val(hebrewDateResult);
  const hebcalParsha = val(parshaResult);
  const omer = val(omerResult);
  const dailyStudy = val(dailyStudyResult);
  const torahCalc = val(torahCalcResult);
  const dailyQuote = val(dailyQuoteResult);
  const parshaTidbits = val(parshaTidbitsResult);
  const tanyaExcerpt = val(tanyaExcerptResult);

  // Use Sefaria parsha as fallback when Hebcal parsha fails
  const parsha = hebcalParsha || dailyStudy?.parsha || null;

  // Fetch Rambam details if daily study succeeded
  let rambam1Details = null;
  let rambam3Details = null;

  if (dailyStudy) {
    const [r1Result, r3Result] = await Promise.allSettled([
      dailyStudy.rambam1?.ref ? fetchRambamDetails(dailyStudy.rambam1.ref) : Promise.resolve(null),
      dailyStudy.rambam3?.ref ? fetchRambamDetails(dailyStudy.rambam3.ref) : Promise.resolve(null),
    ]);
    rambam1Details = val(r1Result);
    rambam3Details = val(r3Result);
  }

  // Build cache, preserving existing values on failure
  const cache = {
    fetchedDate: now.slice(0, 10),

    zmanim: zmanim
      ? { today: zmanim, tomorrow: existing.zmanim?.tomorrow || null, fetchedAt: now }
      : existing.zmanim || { today: null, tomorrow: null, fetchedAt: null },

    hayomYom: hayomYom
      ? { en: hayomYom.hayomEn, he: hayomYom.hayomHe, fetchedAt: now }
      : existing.hayomYom || { en: "", he: "", fetchedAt: null },

    // Limudim now sourced from Chabad.org Daily Study RSS (authoritative)
    limudim: dailyStudyRSS
      ? {
          chumash: dailyStudyRSS.chumash,
          tehillim: dailyStudyRSS.tehillim,
          tanya: dailyStudyRSS.tanya,
          chumashHe: dailyStudyHebrewRSS?.chumashHe || existing.limudim?.chumashHe || "",
          tehillimHe: dailyStudyHebrewRSS?.tehillimHe || existing.limudim?.tehillimHe || "",
          tanyaHe: dailyStudyHebrewRSS?.tanyaHe || existing.limudim?.tanyaHe || "",
          tanyaFirstWords: tanyaExcerpt?.tanyaFirstWords || existing.limudim?.tanyaFirstWords || "",
          tanyaLastWords: tanyaExcerpt?.tanyaLastWords || existing.limudim?.tanyaLastWords || "",
          fetchedAt: now,
        }
      : existing.limudim || { chumash: "", tehillim: "", tanya: "", chumashHe: "", tehillimHe: "", tanyaHe: "", tanyaFirstWords: "", tanyaLastWords: "", fetchedAt: null },

    rambam1: rambam1Details
      ? {
          ...rambam1Details,
          ref: dailyStudy.rambam1.ref,
          description: dailyStudy.rambam1?.description || '',
          heRef: dailyStudy.rambam1?.heRef || rambam1Details.heRef,
          fetchedAt: now,
        }
      : existing.rambam1 || { sefer: '', seferHe: '', hilchos: '', heRef: '', chapters: [], chaptersArabic: [], description: '', ref: '', fetchedAt: null },

    rambam3: rambam3Details
      ? {
          ...rambam3Details,
          ref: dailyStudy.rambam3.ref,
          description: dailyStudy.rambam3?.description || '',
          heRef: dailyStudy.rambam3?.heRef || rambam3Details.heRef,
          fetchedAt: now,
        }
      : existing.rambam3 || { sefer: '', seferHe: '', hilchos: '', heRef: '', chapters: [], chaptersArabic: [], description: '', ref: '', fetchedAt: null },

    tanyaYomi: dailyStudy?.tanyaYomi
      ? { ref: dailyStudy.tanyaYomi.ref, heRef: dailyStudy.tanyaYomi.heRef, description: dailyStudy.tanyaYomi.description, fetchedAt: now }
      : existing.tanyaYomi || { ref: "", heRef: "", description: "", fetchedAt: null },

    hebrewDate: hebrewDate
      ? { hebrew: hebrewDate.hebrew, hebrewYear: hebrewDate.hebrewYear, hebrewMonth: hebrewDate.hebrewMonth, hebrewDay: hebrewDate.hebrewDay, fetchedAt: now }
      : existing.hebrewDate || { hebrew: "", hebrewYear: 0, hebrewMonth: "", hebrewDay: 0, fetchedAt: null },

    parsha: parsha
      ? { name: parsha.name, hebrew: parsha.hebrew, date: parsha.date, fetchedAt: now }
      : existing.parsha || { name: "", hebrew: "", date: "", fetchedAt: null },

    omer: omer
      ? { count: omer.count, fetchedAt: now }
      : existing.omer || { count: null, fetchedAt: null },

    // Pirkei Avos from TorahCalc API
    pirkeiAvos: torahCalc?.pirkeiAvos
      ? { ...torahCalc.pirkeiAvos, fetchedAt: now }
      : existing.pirkeiAvos || null,

    // Daily inspirational quote from Chabad.org
    dailyQuote: dailyQuote
      ? { ...dailyQuote, fetchedAt: now }
      : existing.dailyQuote || null,

    // Parsha tidbits/articles from Chabad.org
    parshaTidbits: parshaTidbits
      ? { items: parshaTidbits, fetchedAt: now }
      : existing.parshaTidbits || null,

    events: existing.events || [],
  };

  // Log warnings for failed fetches
  if (!zmanim) console.warn("[fetchAll] zmanim fetch failed, using cached value");
  if (!hayomYom) console.warn("[fetchAll] hayomYom fetch failed, using cached value");
  if (!dailyStudyRSS) console.warn("[fetchAll] dailyStudyRSS fetch failed, using cached value");
  if (!hebrewDate) console.warn("[fetchAll] hebrewDate fetch failed, using cached value");
  if (!parsha) console.warn("[fetchAll] parsha fetch failed, using cached value");
  if (!dailyStudy) console.warn("[fetchAll] dailyStudy (Sefaria) fetch failed, using cached value");
  if (!torahCalc) console.warn("[fetchAll] torahCalc fetch failed, using cached value");

  await writeJSON(CACHE_FILE, cache);
  return cache;
}

/**
 * Fetch only zmanim and update the cache.
 * Used by Track A scheduler for targeted zmanim refresh.
 * @param {{ zip: string, locationId: string }} config
 * @param {string} [date] — optional YYYY-MM-DD for tomorrow's zmanim
 * @returns {Promise<object>} updated cache object
 */
export async function fetchZmanimOnly(config, date) {
  const { locationId } = config;
  const now = new Date().toISOString();

  const existing = (await readJSON(CACHE_FILE)) || {};
  const zmanim = await fetchZmanim(locationId, date);

  if (!zmanim) {
    console.warn("[fetchZmanimOnly] zmanim fetch failed, cache unchanged");
    return existing;
  }

  const key = date ? "tomorrow" : "today";
  const zmanimEntry = {
    ...existing.zmanim,
    [key]: zmanim,
    fetchedAt: now,
  };

  const cache = { ...existing, zmanim: zmanimEntry };
  await writeJSON(CACHE_FILE, cache);
  return cache;
}

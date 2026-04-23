import { fetchZmanim, fetchHayomYom } from "./chabad.js";
import { fetchHebrewDate, fetchParsha, fetchOmer } from "./hebcal.js";
import { fetchDailyStudy, fetchRambamDetails } from "./sefaria.js";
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
    hebrewDateResult,
    parshaResult,
    omerResult,
    dailyStudyResult,
  ] = await Promise.allSettled([
    fetchZmanim(locationId),
    fetchHayomYom(),
    fetchHebrewDate(),
    fetchParsha(zip),
    fetchOmer(),
    fetchDailyStudy(),
  ]);

  const val = (result) => result.status === "fulfilled" ? result.value : null;

  const zmanim = val(zmanimResult);
  const hayomYom = val(hayomYomResult);
  const hebrewDate = val(hebrewDateResult);
  const parsha = val(parshaResult);
  const omer = val(omerResult);
  const dailyStudy = val(dailyStudyResult);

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
    zmanim: zmanim
      ? { today: zmanim, tomorrow: existing.zmanim?.tomorrow || null, fetchedAt: now }
      : existing.zmanim || { today: null, tomorrow: null, fetchedAt: null },

    hayomYom: hayomYom
      ? { en: hayomYom.hayomEn, he: hayomYom.hayomHe, fetchedAt: now }
      : existing.hayomYom || { en: "", he: "", fetchedAt: null },

    limudim: hayomYom
      ? { chumash: hayomYom.chumash, tehillim: hayomYom.tehillim, tanya: hayomYom.tanya, fetchedAt: now }
      : existing.limudim || { chumash: "", tehillim: "", tanya: "", fetchedAt: null },

    rambam1: rambam1Details
      ? { ...rambam1Details, ref: dailyStudy.rambam1.ref, fetchedAt: now }
      : existing.rambam1 || { sefer: "", seferHe: "", hilchos: "", heRef: "", chapters: [], ref: "", fetchedAt: null },

    rambam3: rambam3Details
      ? { ...rambam3Details, ref: dailyStudy.rambam3.ref, fetchedAt: now }
      : existing.rambam3 || { sefer: "", seferHe: "", hilchos: "", heRef: "", chapters: [], ref: "", fetchedAt: null },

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

    events: existing.events || [],
  };

  // Log warnings for failed fetches
  if (!zmanim) console.warn("[fetchAll] zmanim fetch failed, using cached value");
  if (!hayomYom) console.warn("[fetchAll] hayomYom fetch failed, using cached value");
  if (!hebrewDate) console.warn("[fetchAll] hebrewDate fetch failed, using cached value");
  if (!parsha) console.warn("[fetchAll] parsha fetch failed, using cached value");
  if (!dailyStudy) console.warn("[fetchAll] dailyStudy fetch failed, using cached value");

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

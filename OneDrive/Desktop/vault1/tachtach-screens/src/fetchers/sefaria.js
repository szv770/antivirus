import fetch from "node-fetch";
import { SEFER_HE, hNum } from "../shared/constants.js";

const UA = "Mozilla/5.0 (compatible; TachTach-Screens/1.0)";

/**
 * Fetch daily study calendar from Sefaria.
 * Extracts Daily Rambam (1ch), Daily Rambam (3ch), and Tanya Yomi.
 * @returns {Promise<{rambam1: object, rambam3: object, tanyaYomi: object}|null>}
 */
export async function fetchDailyStudy() {
  try {
    const url = "https://www.sefaria.org/api/calendars?diaspora=1&custom=ashkenazi";
    const resp = await fetch(url, { headers: { "User-Agent": UA } });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();

    const items = data.calendar_items || [];
    const find = (title) => items.find(i => i.title?.en === title);

    const r1 = find("Daily Rambam");
    const r3 = find("Daily Rambam (3 Chapters)");
    const ty = find("Tanya Yomi");

    const extract = (item) => {
      if (!item) return null;
      return {
        title_url: item.url || "",
        ref: item.ref || "",
        heRef: item.heRef || "",
        description: item.description?.en || "",
      };
    };

    return {
      rambam1: extract(r1),
      rambam3: extract(r3),
      tanyaYomi: extract(ty),
    };
  } catch (err) {
    console.error("[sefaria] fetchDailyStudy failed:", err.message);
    return null;
  }
}

/**
 * Fetch detailed Rambam text metadata from Sefaria.
 * @param {string} ref — Sefaria text reference (e.g. "Mishneh Torah, Rest on a Holiday 1")
 * @returns {Promise<{sefer: string, seferHe: string, hilchos: string, heRef: string, chapters: string[]}|null>}
 */
export async function fetchRambamDetails(ref) {
  try {
    const url = `https://www.sefaria.org/api/texts/${encodeURIComponent(ref)}?context=0&pad=0&commentary=0`;
    const resp = await fetch(url, { headers: { "User-Agent": UA } });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();

    const categories = data.categories || [];
    const seferName = categories[2] || "";
    const seferHe = SEFER_HE[seferName] || seferName;
    const hilchos = data.book || "";
    const heRef = data.heRef || "";

    const sections = data.sections || [];
    const toSections = data.toSections || [];
    const from = sections[0];
    const to = toSections[0];

    const chapters = [];
    if (from && to) {
      for (let i = from; i <= to; i++) {
        chapters.push(hNum(i));
      }
    } else if (from) {
      chapters.push(hNum(from));
    }

    return { sefer: seferName, seferHe, hilchos, heRef, chapters };
  } catch (err) {
    console.error("[sefaria] fetchRambamDetails failed:", err.message);
    return null;
  }
}

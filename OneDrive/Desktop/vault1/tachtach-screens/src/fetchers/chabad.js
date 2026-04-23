import fetch from "node-fetch";
import { XMLParser } from "fast-xml-parser";
import * as cheerio from "cheerio";
import { RSS_MAP } from "../shared/constants.js";

const UA = "Mozilla/5.0 (compatible; TachTach-Screens/1.0)";

// ---------------------------------------------------------------------------
// Zmanim
// ---------------------------------------------------------------------------

export function parseZmanimRSS(xml) {
  const parser = new XMLParser();
  const doc = parser.parse(xml);
  const items = doc?.rss?.channel?.item || [];
  const res = {};
  for (const item of items) {
    const title = item.title || "";
    const cat = (item.category || "").trim();
    const m = title.match(/^(.+?) - \d+:/);
    if (m && cat && !cat.includes("min.")) {
      const key = RSS_MAP[m[1].trim()];
      if (key) res[key] = cat;
    }
  }
  return res;
}

/**
 * Fetch zmanim from Chabad.org RSS feed.
 * @param {string} locationId — Chabad.org location ID
 * @param {string} [date] — optional YYYY-MM-DD string (for tomorrow's zmanim)
 * @returns {Promise<Record<string, string>|null>}
 */
export async function fetchZmanim(locationId, date) {
  try {
    let url = `https://www.chabad.org/tools/rss/zmanim.xml?locationid=${locationId}&locationtype=2`;
    if (date) url += `&tdate=${date}`;

    const resp = await fetch(url, { headers: { "User-Agent": UA } });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const xml = await resp.text();
    return parseZmanimRSS(xml);
  } catch (err) {
    console.error("[chabad] fetchZmanim failed:", err.message);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Hayom Yom
// ---------------------------------------------------------------------------

export function parseHayomYom(html) {
  const $ = cheerio.load(html);
  const shiurs = $(".hayom-yom-shiur").toArray().map(el => $(el).text().trim());
  const getShiur = (label) => {
    const s = shiurs.find(t => t.startsWith(label));
    return s ? s.replace(label, "").replace(/^[\s:]+/, "").trim() : "";
  };
  const enStart = html.indexOf("Alter Rebbe");
  const enEnd = html.indexOf("Compiled and arranged");
  let hayomEn = "";
  if (enStart > 0 && enEnd > 0) {
    hayomEn = html.slice(enStart, enEnd)
      .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")
      .replace(/&amp;/g, "&").replace(/&#39;/g, "'")
      .replace(/\d+\s*$/, "").trim();
  }
  const heStart = html.indexOf("רבינו הזקן");
  let hayomHe = "";
  if (heStart > 0) {
    hayomHe = html.slice(heStart, heStart + 700)
      .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")
      .replace(/Wednesday|Monday|Tuesday|Thursday|Friday|Saturday|Sunday/, "")
      .trim().split(/  {3,}/)[0].trim();
  }
  return {
    hayomEn, hayomHe,
    chumash: getShiur("Chumash:"),
    tehillim: getShiur("Tehillim:"),
    tanya: getShiur("Tanya:"),
  };
}

/**
 * Fetch Hayom Yom from Chabad.org.
 * @returns {Promise<{hayomEn: string, hayomHe: string, chumash: string, tehillim: string, tanya: string}|null>}
 */
export async function fetchHayomYom() {
  try {
    const resp = await fetch("https://www.chabad.org/dailystudy/hayomyom.asp", {
      headers: { "User-Agent": UA },
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const html = await resp.text();
    return parseHayomYom(html);
  } catch (err) {
    console.error("[chabad] fetchHayomYom failed:", err.message);
    return null;
  }
}

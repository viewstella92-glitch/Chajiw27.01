// Data for the public SEO pages (/ci/[word] and /zi/[char]).
//
// - No AI is called here. Everything comes from verified data already in the
//   app (HSK dictionary, Make Me a Hanzi via char-data) plus Thai glosses in
//   the table `gloss`.
// - A page may be shown to Google (indexable) only when its Thai gloss row has
//   reviewed = true. Unreviewed pages still work for people (e.g. shared links)
//   but carry noindex. See SEO.md.
import hskDict from "./data/hsk-dict.json";
import { pickReading, getCharInfo } from "./char-data";
import { joinSyllables } from "./validate";
import { serverClient } from "./supabase-server";
import { pinyin as pinyinPro } from "pinyin-pro";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://chajiw27-01.vercel.app").replace(/\/+$/, "");
export const BRAND = "Ahayo";
const LANG = "th";

const isHan = (s) => /^\p{Script=Han}+$/u.test(s);

export function hskText(entry) {
  if (!entry) return null;
  const [hsk2, hsk3] = entry;
  if (hsk2) return "HSK " + hsk2;
  if (hsk3) return "HSK 3.0 ระดับ " + (hsk3 >= 7 ? "7-9" : hsk3);
  return null;
}

// "xǐ huan" -> "xǐhuan"
function joinPinyin(py) {
  const parts = String(py || "").trim().split(/\s+/).filter(Boolean);
  try {
    return joinSyllables(parts) || parts.join("");
  } catch {
    return parts.join("");
  }
}

// Thai glosses with their review state: { word: {key: {text, reviewed}}, char: {...} }
async function glosses(keysByKind) {
  const out = { word: {}, char: {} };
  const db = serverClient();
  if (!db) return out;
  const keys = [...new Set(Object.values(keysByKind).flat())].filter(Boolean);
  if (!keys.length) return out;
  try {
    const { data } = await db
      .from("gloss")
      .select("kind,key,text,reviewed")
      .eq("lang", LANG)
      .in("kind", ["word", "char"])
      .in("key", keys);
    for (const r of data || []) {
      if (out[r.kind] && keysByKind[r.kind]?.includes(r.key)) out[r.kind][r.key] = { text: r.text, reviewed: Boolean(r.reviewed) };
    }
  } catch {}
  return out;
}

function wordsContaining(word, limit = 8) {
  const chars = Array.from(word);
  const out = [];
  for (const [w, entry] of Object.entries(hskDict)) {
    if (w === word || w.length < 2 || w.length > 4 || !chars.some((c) => w.includes(c))) continue;
    const [hsk2, hsk3, readings] = entry;
    const r = pickReading(readings);
    if (!r.en) continue;
    const level = Math.min(hsk2 || 99, hsk3 || 99);
    out.push({ hanzi: w, pinyin: joinPinyin(r.pinyin), en: r.en, rank: level * 10 + w.length });
  }
  out.sort((a, b) => a.rank - b.rank);
  return out.slice(0, limit).map(({ rank, ...w }) => w);
}

export async function getWordPage(raw) {
  const word = String(raw || "").normalize("NFKC").trim();
  if (!word || word.length > 8 || !isHan(word)) return null;
  const entry = hskDict[word];
  if (!entry) return null;
  const r = pickReading(entry[2]);
  const chars = Array.from(word);
  const related = wordsContaining(word);
  const g = await glosses({ word: [word, ...related.map((w) => w.hanzi)], char: chars });
  const syllables = (() => {
    try {
      return pinyinPro(word, { type: "array" });
    } catch {
      return [];
    }
  })();
  const own = g.word[word] || null;
  return {
    hanzi: word,
    pinyin: joinPinyin(r.pinyin),
    en: r.en,
    th: own?.text || "",
    hsk: hskText(entry),
    indexable: Boolean(own?.reviewed),
    chars: chars.map((c, i) => ({ hanzi: c, pinyin: syllables[i] || "", th: g.char[c]?.text || "" })),
    related: related.map((w) => ({ ...w, th: g.word[w.hanzi]?.text || "" })),
  };
}

export async function getCharPage(raw) {
  const chars = Array.from(String(raw || "").normalize("NFKC").trim());
  if (chars.length !== 1 || !isHan(chars[0])) return null;
  const ch = chars[0];
  const info = await getCharInfo(ch, LANG);
  if (!info?.found) return null;
  const g = await glosses({ char: [ch] });
  return {
    ...info,
    words: (info.words || []).map((w) => ({ ...w, pinyin: joinPinyin(w.pinyin) })),
    indexable: Boolean(g.char[ch]?.reviewed),
  };
}

// Everything Google may see, for sitemap.xml.
export async function listIndexable() {
  const db = serverClient();
  if (!db) return [];
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("gloss")
      .select("kind,key,created_at")
      .eq("lang", LANG)
      .eq("reviewed", true)
      .in("kind", ["word", "char"])
      .range(from, from + 999);
    if (error || !data) break;
    for (const r of data) {
      if (r.kind === "word" && !hskDict[r.key]) continue;
      out.push({ path: (r.kind === "word" ? "/ci/" : "/zi/") + encodeURIComponent(r.key), updated: r.created_at });
    }
    if (data.length < 1000) break;
  }
  return out;
}

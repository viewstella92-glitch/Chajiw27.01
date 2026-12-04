// Verified character data for the tap card, no AI involved.
//
// Source: Make Me a Hanzi dictionary.txt (LGPL, derived from Unihan and
// CJKlib), fetched unmodified from a pinned commit and kept in memory.
// Words that contain a character come from the HSK list already in the app.
import hskDict from "./data/hsk-dict.json";
import { COMPONENTS_TH } from "./data/components-th";
import { pinyin as pinyinPro } from "pinyin-pro";
import { serverClient } from "./supabase-server";

const COMMIT = "618dbab8a8ddefb958763c8b4afbaa741a4460de";
const SOURCES = [
  `https://cdn.jsdelivr.net/gh/skishore/makemeahanzi@${COMMIT}/dictionary.txt`,
  `https://raw.githubusercontent.com/skishore/makemeahanzi/${COMMIT}/dictionary.txt`,
];

let dictPromise = null;

export async function loadDict() {
  if (!dictPromise) {
    dictPromise = (async () => {
      let lastError;
      for (const url of SOURCES) {
        try {
          const res = await fetch(url, { cache: "no-store" });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const text = await res.text();
          const map = new Map();
          for (const line of text.split("\n")) {
            if (!line.trim()) continue;
            try {
              const e = JSON.parse(line);
              map.set(e.character, e);
            } catch {}
          }
          if (map.size > 1000) return map;
          throw new Error("dictionary too small");
        } catch (e) {
          lastError = e;
        }
      }
      throw lastError || new Error("dictionary unavailable");
    })().catch((e) => {
      dictPromise = null; // try again on the next request
      throw e;
    });
  }
  return dictPromise;
}

export const IDS_RE = /[\u2FF0-\u2FFB？]/g;
const IDS = /[⿰-⿻？]/g;
const plain = (py) => String(py || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function partsOf(decomposition) {
  const parts = Array.from(String(decomposition || "").replace(IDS, ""));
  return parts.filter((p, i) => parts.indexOf(p) === i);
}

// Standard readings of component forms (the source lists some oddly, e.g. 宀 as gài).
const COMPONENT_PINYIN = { "宀": "mián", "亻": "rén", "氵": "shuǐ", "扌": "shǒu", "忄": "xīn", "讠": "yán", "钅": "jīn", "饣": "shí", "纟": "sī", "艹": "cǎo", "辶": "chuò", "阝": "fù", "刂": "dāo", "冫": "bīng", "礻": "shì", "衤": "yī", "犭": "quǎn", "疒": "nè", "彳": "chì", "攵": "pū", "灬": "huǒ", "罒": "wǎng", "冖": "mì", "亠": "tóu", "廴": "yǐn", "⺮": "zhú", "爫": "zhǎo", "⻊": "zú" };

// Prefer a reading with a tone mark (子 has "zi" listed before "zǐ").
function readingOf(entry, ch) {
  if (COMPONENT_PINYIN[ch]) return COMPONENT_PINYIN[ch];
  const list = Array.isArray(entry?.pinyin) ? entry.pinyin.filter(Boolean) : [];
  const toned = list.find((r) => /[\u0300-\u036f]/.test(r.normalize("NFD")));
  return toned || pinyinPro(ch) || list[0] || "";
}

// Drop proper-noun senses ("Youhao district of ...") and cross references.
export function cleanGloss(gloss) {
  const senses = String(gloss || "").split(/;\s*/).filter((g) => g && !/^[A-Z]/.test(g) && !/^(also pr\.|see |variant of|old variant)/i.test(g));
  return senses;
}

// A word can have several readings; show the one with the most everyday senses
// (好处: "hǎo chu, benefit" rather than "hǎo chǔ, easy to get along with").
export function pickReading(readings) {
  let best = null;
  for (const [py, gloss] of readings || []) {
    const senses = cleanGloss(gloss);
    if (!best || senses.length > best.senses.length) best = { py, senses };
  }
  return best ? { pinyin: best.py, en: best.senses.slice(0, 3).join("; ") } : { pinyin: "", en: "" };
}

function hskLabel(hsk2, hsk3) {
  if (hsk2) return "HSK " + hsk2;
  if (hsk3) return "HSK 3.0 · " + (hsk3 >= 7 ? "7-9" : hsk3);
  return null;
}

function meaningOf(ch, entry) {
  if (COMPONENTS_TH[ch]) return { th: COMPONENTS_TH[ch], en: entry?.definition || "" };
  return { th: "", en: entry?.definition || "" };
}

function soundNote(charPy, phonPy) {
  if (!charPy || !phonPy) return "";
  if (charPy === phonPy) return "อ่านเหมือนกันทุกอย่าง";
  if (plain(charPy) === plain(phonPy)) return "เสียงเดียวกัน ต่างแค่วรรณยุกต์";
  const a = plain(charPy), b = plain(phonPy);
  if (a.slice(-2) === b.slice(-2)) return "เสียงท้ายคล้ายกัน";
  return "ปัจจุบันเสียงเปลี่ยนไปจากเดิมแล้ว ใช้เดาได้ไม่เสมอไป";
}

function relatedWords(ch, limit = 8) {
  const out = [];
  for (const [word, entry] of Object.entries(hskDict)) {
    if (word.length < 2 || word.length > 4 || !word.includes(ch)) continue;
    const [hsk2, hsk3, readings] = entry;
    const r = pickReading(readings);
    if (!r.en) continue;
    const level = Math.min(hsk2 || 99, hsk3 || 99);
    out.push({ hanzi: word, pinyin: r.pinyin, en: r.en, hsk: hskLabel(hsk2, hsk3), rank: level * 10 + word.length });
  }
  out.sort((a, b) => a.rank - b.rank);
  return out.slice(0, limit).map(({ rank, ...w }) => w);
}

// Learner translations (table gloss), filled once per language by /api/lab/translate.
export const LANGS = ["th"];
async function glossFor(lang, keysByKind) {
  const out = { word: {}, char: {}, hint: {} };
  const db = serverClient();
  if (!db) return out;
  const keys = [...new Set(Object.values(keysByKind).flat())];
  if (!keys.length) return out;
  try {
    const { data } = await db.from("gloss").select("kind,key,text").eq("lang", lang).in("key", keys);
    for (const r of data || []) if (out[r.kind]) out[r.kind][r.key] = r.text;
  } catch {}
  return out;
}

export async function getCharInfo(ch, lang = "th") {
  const dict = await loadDict();
  const entry = dict.get(ch);
  const py = readingOf(entry, ch);
  const single = hskDict[ch];
  const info = {
    hanzi: ch,
    pinyin: py,
    readings: Array.isArray(entry?.pinyin) ? entry.pinyin : [py],
    meaning: meaningOf(ch, entry),
    hsk: single ? hskLabel(single[0], single[1]) : null,
    radical: entry?.radical ? { hanzi: entry.radical, ...meaningOf(entry.radical, dict.get(entry.radical)) } : null,
    parts: [],
    how: null,
    words: relatedWords(ch),
    found: Boolean(entry),
  };
  const partKeys = entry ? partsOf(entry.decomposition) : [];
  const g = await glossFor(lang, { char: [ch, ...partKeys, entry?.radical].filter(Boolean), word: info.words.map((w) => w.hanzi) });
  const local = (c, m) => (g.char[c] ? { ...m, th: m.th || g.char[c] } : m);
  info.meaning = g.char[ch] ? { ...info.meaning, th: g.char[ch] } : info.meaning;
  if (info.radical) info.radical = local(info.radical.hanzi, info.radical);
  info.words = info.words.map((w) => ({ ...w, th: g.word[w.hanzi] || "" }));
  if (!entry) return info;

  const ety = entry.etymology || null;
  const semantic = ety?.semantic || null;
  const phonetic = ety?.phonetic || null;

  // A picture character is not built from parts; splitting 山 into 凵 + 丨 would mislead.
  info.parts = (ety?.type === "pictographic" ? [] : partsOf(entry.decomposition))
    .filter((p) => p !== ch)
    .map((p) => {
      const pe = dict.get(p);
      return {
        hanzi: p,
        pinyin: readingOf(pe, p),
        meaning: local(p, meaningOf(p, pe)),
        role: p === semantic ? "meaning" : p === phonetic ? "sound" : null,
      };
    });

  if (ety?.type === "pictophonetic") {
    const phonPy = phonetic ? readingOf(dict.get(phonetic), phonetic) : "";
    info.how = {
      type: "pictophonetic",
      title: "อักษรภาพ+เสียง (形声字)",
      text: [
        semantic ? `ส่วน ${semantic} บอกหมวดความหมาย` : "",
        phonetic ? `ส่วน ${phonetic} (${phonPy}) บอกเสียงอ่าน: ${soundNote(py, phonPy)}` : "",
      ].filter(Boolean).join(" · "),
      tip: "ตัวอักษรจีนส่วนใหญ่สร้างแบบนี้ ถ้าจำส่วนบอกเสียงได้ จะเดาวิธีอ่านตัวใหม่ได้บ่อยขึ้น",
    };
  } else if (ety?.type === "pictographic") {
    info.how = { type: "pictographic", title: "อักษรภาพ (象形字)", text: g.hint[ch] || "วาดจากรูปร่างของสิ่งนั้นจริงๆ แล้วค่อยๆ ลดเส้นจนเป็นตัวอักษร", hintEn: g.hint[ch] ? "" : ety.hint || "" };
  } else if (ety?.type === "ideographic") {
    info.how = { type: "ideographic", title: "อักษรรวมความหมาย (会意字)", text: g.hint[ch] || "นำความหมายของส่วนประกอบมารวมกันเป็นความหมายใหม่", hintEn: g.hint[ch] ? "" : ety.hint || "" };
  }
  if (info.how && g.hint[ch]) info.how.ai = true;
  return info;
}

// Scoring for the accuracy test set (lib/data/accuracy-set.js).
// Pure functions: no network, no AI — easy to run anywhere.
import { hanOnly, PHRASE_PINYIN } from "./validate";

const chars = (s) => Array.from(String(s || ""));

// "南京~市 长江~大桥" → sentence, required and optional boundary offsets
// (an offset i is the gap between Han character i-1 and i).
export function parseSeg(marked) {
  const required = new Set();
  const optional = new Set();
  let han = "";
  let pending = null;
  for (const ch of chars(marked)) {
    if (ch === " ") pending = pending === "opt" ? "opt" : "req";
    else if (ch === "~") pending = "opt";
    else {
      const pos = chars(hanOnly(han)).length;
      if (pending && pos > 0 && hanOnly(ch)) (pending === "req" ? required : optional).add(pos);
      if (hanOnly(ch)) pending = null;
      han += ch;
    }
  }
  return { sentence: han, required, optional, length: chars(hanOnly(han)).length };
}

function boundariesOf(words) {
  const out = new Set();
  let pos = 0;
  for (const w of words || []) {
    const n = chars(hanOnly(w?.hanzi)).length;
    if (!n) continue;
    if (pos > 0) out.add(pos);
    pos += n;
  }
  return { set: out, total: pos };
}

// Compares the AI's words with the marked sentence.
export function scoreSeg(item, words) {
  const gold = parseSeg(item.s);
  const han = chars(hanOnly(gold.sentence));
  const pred = boundariesOf(words);
  const errors = [];
  if (pred.total !== han.length) {
    errors.push({ type: "rebuild", note: "คำที่ได้ต่อกันไม่ครบประโยค" });
  } else {
    for (const b of gold.required) {
      if (!pred.set.has(b)) errors.push({ type: "merged", at: han[b - 1] + "|" + han[b], note: `ควรแยก ${han[b - 1]} | ${han[b]}` });
    }
    for (const b of pred.set) {
      if (!gold.required.has(b) && !gold.optional.has(b)) {
        errors.push({ type: "split", at: han[b - 1] + han[b], note: `ไม่ควรแยก ${han[b - 1]}${han[b]}` });
      }
    }
  }
  return {
    sentence: gold.sentence,
    trap: item.trap || null,
    got: (words || []).map((w) => w?.hanzi).filter(Boolean).join(" / "),
    ok: errors.length === 0,
    errors,
  };
}

// ---- pinyin ----

const TONE_MARKS = /[̀́̄̌]/g;
const base = (syl) => String(syl || "").normalize("NFD").replace(TONE_MARKS, "").normalize("NFC").toLowerCase();
const isNeutral = (syl) => base(syl) === String(syl || "").normalize("NFC").toLowerCase();

// gold / got: arrays of syllables, one per Han character.
export function scorePinyin(item, got) {
  const han = chars(hanOnly(item.s));
  const gold = item.py.trim().split(/\s+/);
  const errors = [];
  const soft = [];
  if (gold.length !== han.length) {
    return { sentence: han.join(""), ok: false, errors: [{ note: "ข้อมูลทดสอบผิด: จำนวนพินอินไม่เท่าจำนวนตัวอักษร" }], soft, got: (got || []).join(" ") };
  }
  han.forEach((ch, i) => {
    const want = gold[i].normalize("NFC");
    const have = String(got?.[i] || "").normalize("NFC");
    if (want === have) return;
    if (base(want) === base(have) && (/[一不]/.test(ch) || isNeutral(want) || isNeutral(have))) {
      soft.push({ ch, want, have });
      return;
    }
    errors.push({ ch, want, have, note: `${ch}: ควรเป็น ${want} ได้ ${have || "—"}` });
  });
  return { sentence: han.join(""), ok: errors.length === 0, errors, soft, got: (got || []).join(" ") };
}

// Reproduces the app's pinyin path for words already segmented by hand:
// sentence-context pinyin, then the dictionary's one-reading correction
// (the same rule as applyDictionary in lib/validate.js).
export function pipelinePinyin(item, pinyinOf, dict) {
  const words = item.s.trim().split(/\s+/);
  const all = pinyinOf(hanOnly(words.join("")));
  const out = [];
  let cursor = 0;
  for (const w of words) {
    const n = chars(hanOnly(w)).length;
    const own = all.slice(cursor, cursor + n);
    cursor += n;
    if (PHRASE_PINYIN[hanOnly(w)] && PHRASE_PINYIN[hanOnly(w)].split(" ").length === n) {
      out.push(...PHRASE_PINYIN[hanOnly(w)].split(" "));
      continue;
    }
    const entry = dict[w];
    if (entry) {
      const readings = entry[2];
      const plain = (p) => String(p).toLowerCase().replace(/[\s']/g, "");
      const matches = readings.some(([py]) => plain(py) === plain(own.join("")));
      if (!matches && readings.length === 1 && !/[一不]/.test(w)) {
        out.push(...readings[0][0].split(" "));
        continue;
      }
    }
    out.push(...own);
  }
  return out;
}

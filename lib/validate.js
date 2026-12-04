// Checks and repairs AI sentence analyses with deterministic rules, so the
// learner never sees pinyin or segmentation that disagrees with the sentence.
// Pure functions: the pinyin engine is passed in, which keeps this testable.

const HAN = /\p{Script=Han}/u;

export function hanOnly(text) {
  return Array.from(String(text || "")).filter((ch) => HAN.test(ch)).join("");
}

// Letters, digits and Han characters only — punctuation and spaces dropped.
function coreText(text) {
  return String(text || "").normalize("NFKC").replace(/[^\p{L}\p{N}]/gu, "");
}

// True when the AI's words, joined, reproduce the sentence exactly
// (ignoring punctuation and spacing).
export function segmentationMatches(sentence, words) {
  if (!Array.isArray(words) || words.length === 0) return false;
  const joined = words.map((w) => String(w?.hanzi || "")).join("");
  return coreText(joined) === coreText(sentence);
}

const TONE_MARKS = {
  a: "āáǎà", e: "ēéěè", i: "īíǐì", o: "ōóǒò", u: "ūúǔù", "ü": "ǖǘǚǜ",
};

// Tone of one marked syllable such as "xǐ" → 3, "huan" → 5.
export function toneOf(syllable) {
  for (const ch of String(syllable || "")) {
    for (const marks of Object.values(TONE_MARKS)) {
      const i = marks.indexOf(ch);
      if (i >= 0) return i + 1;
    }
  }
  return 5;
}

// Joins syllables into one word, adding an apostrophe before a syllable that
// starts with a, o or e (xī'ān), as standard pinyin spelling requires.
export function joinSyllables(syllables) {
  return syllables
    .map((s, i) => (i > 0 && /^[aoeāáǎàōóǒòēéěè]/i.test(s) ? "'" + s : s))
    .join("");
}

// pinyinOf(hanString) must return one marked syllable per Han character.
// The whole sentence is converted at once so polyphones (行, 了, 还 …) are
// read in context, then the syllables are handed back to each word.
export function applyPinyin(sentence, words, pinyinOf) {
  const han = hanOnly(sentence);
  let syllables;
  try {
    syllables = pinyinOf(han);
  } catch {
    return { words, applied: false };
  }
  if (!Array.isArray(syllables) || syllables.length !== Array.from(han).length) {
    return { words, applied: false };
  }

  let cursor = 0;
  const out = words.map((w) => {
    const count = Array.from(hanOnly(w.hanzi)).length;
    if (count === 0) return w;
    const fixed = PHRASE_PINYIN[hanOnly(w.hanzi)];
    let own = syllables.slice(cursor, cursor + count);
    cursor += count;
    if (fixed) {
      const fixedSyl = fixed.split(" ");
      if (fixedSyl.length === count) own = fixedSyl;
    }
    const tones = own.map(toneOf);
    const pinyin = joinSyllables(own);
    const changed = String(w.pinyin || "").replace(/[\s']/g, "").toLowerCase() !== pinyin.replace(/'/g, "").toLowerCase();
    return {
      ...w,
      pinyin,
      tones,
      tone: tones[0],
      ...(changed && w.pinyin ? { aiPinyin: w.pinyin } : {}),
    };
  });
  return { words: out, applied: cursor === syllables.length };
}

// Pinyin for a free sentence (examples), keeping punctuation. When a dictionary
// is given, syllables of the same word are joined (xǐhuan, not xǐ huan) using
// the longest dictionary match at each position.
// Pinyin is written with Western punctuation.
const PUNCT = { "。": ".", "，": ",", "、": ",", "！": "!", "？": "?", "：": ":", "；": ";", "“": "\"", "”": "\"", "‘": "'", "’": "'", "（": "(", "）": ")", "《": "«", "》": "»", "…": "…" };

export function sentencePinyin(text, pinyinOf, dict) {
  const chars = Array.from(String(text || ""));
  const hanChars = chars.filter((ch) => HAN.test(ch));
  if (!hanChars.length) return null;
  let syllables;
  try {
    syllables = pinyinOf(hanChars.join(""));
  } catch {
    return null;
  }
  if (!Array.isArray(syllables) || syllables.length !== hanChars.length) return null;

  // Split the text into runs of Han characters and everything else.
  const tokens = [];
  let si = 0;
  for (let i = 0; i < chars.length; ) {
    const ch = chars[i];
    if (HAN.test(ch)) {
      let j = i;
      while (j < chars.length && HAN.test(chars[j])) j++;
      const run = chars.slice(i, j);
      const runSyl = syllables.slice(si, si + run.length);
      si += run.length;
      // Longest-match word grouping inside the run.
      for (let k = 0; k < run.length; ) {
        let len = 1;
        if (dict) {
          for (let L = Math.min(4, run.length - k); L > 1; L--) {
            if (dict[run.slice(k, k + L).join("")]) { len = L; break; }
          }
        }
        tokens.push({ t: "w", v: joinSyllables(runSyl.slice(k, k + len)) });
        k += len;
      }
      i = j;
    } else {
      if (!/\s/.test(ch)) tokens.push({ t: "p", v: PUNCT[ch] || ch });
      i++;
    }
  }
  let out = "";
  for (const tok of tokens) {
    if (tok.t === "w") out += (out && !/[\s"'(«]$/.test(out) ? " " : "") + tok.v;
    else out += tok.v;
  }
  return out.charAt(0).toUpperCase() + out.slice(1);
}

const ROLE_SET = new Set(["ประธาน", "กริยาหลัก", "กริยาช่วย", "กรรม", "ส่วนขยาย", "ขยายเวลา/สถานที่", "คำเชื่อม", "อนุภาค", "อื่นๆ"]);

// Clamps fields to allowed values so the UI never receives junk.
export function tidyFields(analysis, patternTags) {
  const hsk = (v) => {
    const n = parseInt(String(v ?? "").match(/\d+/)?.[0], 10);
    return n >= 1 && n <= 6 ? String(n) : "unknown";
  };
  return {
    ...analysis,
    hsk: hsk(analysis.hsk),
    patternTag: patternTags.includes(analysis.patternTag) ? analysis.patternTag : undefined,
    words: analysis.words.filter((w) => String(w?.hanzi || "").trim()).map((w) => ({
      ...w,
      hanzi: String(w.hanzi || "").trim(),
      hsk: hsk(w.hsk),
      role: ROLE_SET.has(w.role) ? w.role : "อื่นๆ",
    })),
  };
}

// ---- Official HSK lists + dictionary (complete-hsk-vocabulary, MIT; meanings from CC-CEDICT) ----
// dict[word] = [hsk2Level (0 = not listed), hsk3Level (0 = not listed, 7 = 7-9), [[pinyin "xǐ huan", englishGloss], …]]

const plain = (p) => String(p || "").toLowerCase().replace(/[\s']/g, "");

export function applyDictionary(words, dict) {
  let officialMax = 0;
  const out = words.map((w) => {
    const hanzi = String(w.hanzi || "");
    if (!hanOnly(hanzi)) return w;
    const entry = dict[hanzi];
    if (!entry) {
      // Not an HSK word: do not show an AI guess as if it were official.
      return { ...w, hsk: "unknown", hskSource: "none", aiHsk: w.hsk };
    }
    const [hsk2, hsk3, readings] = entry;
    if (hsk2 > officialMax) officialMax = hsk2;
    const next = {
      ...w,
      hsk: hsk2 ? String(hsk2) : "unknown",
      hskNew: hsk3 ? (hsk3 >= 7 ? "7-9" : String(hsk3)) : undefined,
      hskSource: "official",
      ...(String(w.hsk) !== String(hsk2 || "unknown") ? { aiHsk: w.hsk } : {}),
    };
    const current = plain(w.pinyin);
    const match = readings.find(([py]) => plain(py) === current);
    if (match) {
      next.dictGloss = match[1];
      next.pinyinCheck = "dictionary";
    } else if (readings.length === 1 && !/[一不]/.test(hanzi)) {
      // Only one reading exists for this word, so the dictionary is right.
      // 一 and 不 are skipped: their tone changes with the next syllable.
      const syllables = readings[0][0].split(" ");
      const tones = syllables.map(toneOf);
      next.dictGloss = readings[0][1];
      next.pinyinCheck = "corrected";
      next.enginePinyin = w.pinyin;
      next.pinyin = joinSyllables(syllables);
      next.tones = tones;
      next.tone = tones[0];
    } else {
      next.dictGloss = readings.map(([py, gl]) => `${py}: ${gl}`).join(" | ");
      next.pinyinCheck = "context";
    }
    return next;
  });
  return { words: out, sentenceHsk: officialMax ? String(officialMax) : null };
}

// Thai glosses for the small words the AI most often drops.
const PARTICLE_TH = {
  了: "คำช่วย: เกิดขึ้นแล้ว/เปลี่ยนสภาพ", 的: "ของ / คำเชื่อมคำขยาย", 吗: "ไหม (คำถาม)", 呢: "ล่ะ (คำลงท้าย)",
  吧: "เถอะ / นะ (คำลงท้าย)", 着: "คำช่วย: กำลัง…อยู่", 过: "คำช่วย: เคย", 地: "คำเชื่อมกริยาวิเศษณ์",
  得: "คำเชื่อมบอกผล/ระดับ", 啊: "อา (คำลงท้าย)", 们: "พวก (พหูพจน์)",
};

// Words whose reading depends on the word itself, where the sentence-level
// engine often picks the wrong tone or sound. Keys are the full word.
export const PHRASE_PINYIN = {
  "还书": "huán shū", "还钱": "huán qián", "还给": "huán gěi",
  "有空": "yǒu kòng", "没空": "méi kòng", "空闲": "kòng xián",
  "得走": "děi zǒu", "得去": "děi qù", "得回": "děi huí",
  "慢慢地": "màn màn de", "调到": "diào dào", "调动": "diào dòng",
  "教书": "jiāo shū", "教我们": "jiāo wǒ men", "教中文": "jiāo zhōng wén",
};

// When the AI's words skip characters of the sentence (it often drops 了 or
// 的), put the missing characters back as their own words, in order.
// Returns the repaired word list, or null if the words cannot be lined up
// with the sentence (changed or invented characters).
export function repairSegmentation(sentence, words) {
  if (!Array.isArray(words)) return null;
  const han = Array.from(hanOnly(sentence));
  const out = [];
  let cursor = 0;
  const pushGap = (upTo) => {
    for (; cursor < upTo; cursor++) out.push({
      hanzi: han[cursor],
      thai: PARTICLE_TH[han[cursor]] || "",
      role: PARTICLE_TH[han[cursor]] ? "อนุภาค" : "อื่นๆ",
      repaired: true,
    });
  };
  for (const w of words) {
    const piece = Array.from(hanOnly(w?.hanzi));
    if (!piece.length) continue;
    let at = -1;
    for (let i = cursor; i + piece.length <= han.length; i++) {
      if (piece.every((ch, k) => han[i + k] === ch)) { at = i; break; }
    }
    if (at < 0) return null;
    if (at - cursor > 2) return null; // more than a small gap: too unsure to patch
    pushGap(at);
    out.push({ ...w, hanzi: piece.join("") });
    cursor += piece.length;
  }
  if (han.length - cursor > 2) return null;
  pushGap(han.length);
  return out;
}

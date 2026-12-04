// The sentence-analysis pipeline shared by /api/segment and /api/accuracy,
// so the accuracy test measures exactly what learners receive.
import { createClient } from "@supabase/supabase-js";
import { callTextLLM } from "./llm";
import { PATTERN_TAGS } from "./theme";
import { pinyin as pinyinPro } from "pinyin-pro";
import { segmentationMatches, repairSegmentation, applyPinyin, sentencePinyin, tidyFields, applyDictionary } from "./validate";
import hskDict from "./data/hsk-dict.json";

// One tone-marked syllable per Han character, read in sentence context.
export const pinyinOf = (han) => pinyinPro(han, { type: "array" });

const ROLE_ORDER = [
  "ประธาน",
  "กริยาหลัก",
  "กริยาช่วย",
  "กรรม",
  "ส่วนขยาย",
  "ขยายเวลา/สถานที่",
  "คำเชื่อม",
  "อนุภาค",
  "อื่นๆ",
];

const ANALYSIS_VERSION = "seg-v4"; // v4: example pinyin joined by word
export const MAX_SENTENCE_LENGTH = 2000;

function normalizeSentence(value) {
  return String(value || "").normalize("NFKC").replace(/\s+/g, " ").trim();
}

function getCacheClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Returns { analysis, cache: "HIT" | "MISS" | "SKIP" }.
// readCache / writeCache let the accuracy test measure fresh AI output
// without touching the shared cache.
export async function analyzeSentence(text, { readCache = true, writeCache = true, meter = null, beforeAI = null } = {}) {
    const normalizedText = normalizeSentence(text);
    const cache = getCacheClient();

    // Shared cache: the same normalized sentence is analyzed only once for all users.
    if (cache && readCache) {
      try {
        const { data, error } = await cache
          .from("juzi_sentence_cache")
          .select("analysis")
          .eq("normalized_text", normalizedText)
          .eq("analysis_version", ANALYSIS_VERSION)
          .maybeSingle();

        if (!error && data?.analysis) return { analysis: data.analysis, cache: "HIT" };
      } catch (cacheReadError) {
        console.warn("Juzi shared cache read failed:", cacheReadError?.message || cacheReadError);
      }
    }

    const roleList = ROLE_ORDER.map((r) => `"${r}"`).join(", ");
    const tagList = PATTERN_TAGS.map((t) => `"${t}"`).join(", ");
    const prompt = `แยกประโยคภาษาจีนต่อไปนี้ออกเป็น "คำ" (word segmentation ไม่ใช่การแยกทีละอักษร/พยางค์) พร้อมวิเคราะห์ไวยากรณ์ แล้วตอบกลับเป็น JSON เท่านั้น ห้ามมีข้อความอื่นนอก JSON

ประโยค: "${text}"

รูปแบบ JSON ที่ต้องการ:
{
  "translation": "คำแปลไทยของทั้งประโยค แบบเป็นธรรมชาติ",
  "pattern": "อธิบายโครงสร้างไวยากรณ์ของประโยคนี้สั้นๆ เป็นภาษาไทย 1-2 ประโยค",
  "patternTag": "แท็กหมวดโครงสร้างไวยากรณ์หลักของประโยคนี้ เลือกจากรายการนี้เท่านั้น (เลือกแท็กเดียวที่ตรงที่สุด): [${tagList}]",
  "hsk": "ระดับ HSK โดยประมาณของประโยคนี้ทั้งประโยค ตอบเป็นตัวเลข 1-6 เท่านั้น (ประเมินจากคำศัพท์/ไวยากรณ์ที่ยากที่สุดในประโยค ตามมาตรฐาน HSK เก่า 1-6 ระดับ)",
  "words": [
    {
      "hanzi": "ตัวอักษรจีนของคำนี้",
      "pinyin": "พินอินพร้อมวรรณยุกต์ เช่น wǒ",
      "tone": ตัวเลข 1-5 (1-4 คือวรรณยุกต์หลัก 5 คือเสียงเบา),
      "thai": "คำแปลไทยสั้นๆ ของคำนี้",
      "pos": "ชนิดคำแบบสั้นๆ เป็นภาษาไทย",
      "role": "หน้าที่ไวยากรณ์ของคำนี้ในประโยคนี้ เลือกจากรายการนี้เท่านั้น: [${roleList}]",
      "example": {
        "hanzi": "ประโยคตัวอย่างอื่นที่ใช้คำนี้",
        "pinyin": "พินอินของประโยคตัวอย่าง",
        "thai": "คำแปลไทยของประโยคตัวอย่าง"
      }
    }
  ]
}

แยกคำให้ถูกต้องตามหลักภาษาศาสตร์จีน เช่น 图书馆 ต้องเป็นคำเดียว ไม่ใช่ 图/书/馆`;

    // Ask the AI, and ask once more if its words do not rebuild the sentence.
    // The cache missed, so the AI is needed: this is where credits are reserved.
    if (beforeAI) await beforeAI();
    let raw = await callTextLLM(prompt, meter);
    let segmentationOk = segmentationMatches(text, raw?.words);
    if (!segmentationOk) {
      const retry = await callTextLLM(prompt + `

สำคัญมาก: เมื่อนำ "hanzi" ของทุกคำใน words มาต่อกันตามลำดับ ต้องได้ประโยค "${text}" ครบทุกตัวอักษร ห้ามตัด เพิ่ม หรือเปลี่ยนตัวอักษรใดๆ (ไม่ต้องใส่เครื่องหมายวรรคตอนเป็นคำ)`, meter).catch(() => null);
      if (retry && segmentationMatches(text, retry.words)) {
        raw = retry;
        segmentationOk = true;
      }
    }
    if (!raw || !Array.isArray(raw.words)) throw new Error("AI ตอบกลับในรูปแบบที่ไม่ถูกต้อง");
    // Still missing characters: put them back so the learner sees the whole sentence.
    let repaired = false;
    if (!segmentationOk) {
      const fixed = repairSegmentation(text, raw.words);
      if (fixed && segmentationMatches(text, fixed)) {
        raw = { ...raw, words: fixed };
        segmentationOk = true;
        repaired = true;
      }
    }

    // Replace AI pinyin with dictionary pinyin read in sentence context.
    let parsed = tidyFields(raw, PATTERN_TAGS);
    const withPinyin = segmentationOk ? applyPinyin(text, parsed.words, pinyinOf) : { words: parsed.words, applied: false };
    parsed.words = withPinyin.words.map((w) => {
      const ex = w.example && typeof w.example === "object" ? w.example : null;
      const exPinyin = ex?.hanzi ? sentencePinyin(ex.hanzi, pinyinOf, hskDict) : null;
      return ex && exPinyin ? { ...w, example: { ...ex, pinyin: exPinyin } } : w;
    });
    // Official HSK levels and a dictionary check for each word.
    const checked = applyDictionary(parsed.words, hskDict);
    parsed.words = checked.words;
    if (checked.sentenceHsk) parsed.hsk = checked.sentenceHsk;
    parsed.sentencePinyin = sentencePinyin(text, pinyinOf, hskDict) || undefined;
    parsed.quality = {
      segmentation: repaired ? "repaired" : segmentationOk ? "checked" : "mismatch",
      pinyin: withPinyin.applied ? "dictionary" : "ai",
      hsk: checked.sentenceHsk ? "official" : "ai",
      aiGenerated: ["translation", "thai", "role", "pos", "example"],
    };

    // Only fully checked results are shared with other users.
    const cacheable = segmentationOk && !repaired && withPinyin.applied;
    // Cache failures must never prevent the learner from receiving the AI result.
    if (cache && writeCache && cacheable && Array.isArray(parsed.words)) {
      try {
        const { error } = await cache.from("juzi_sentence_cache").insert({
          normalized_text: normalizedText,
          original_text: text,
          analysis: parsed,
          analysis_version: ANALYSIS_VERSION,
        });

        // 23505 means another request/user saved the same sentence first.
        if (error && error.code !== "23505") {
          console.warn("Juzi shared cache write failed:", error.message);
        }
      } catch (cacheWriteError) {
        console.warn("Juzi shared cache write failed:", cacheWriteError?.message || cacheWriteError);
      }
    }

    return { analysis: parsed, cache: cacheable ? "MISS" : "SKIP" };
}

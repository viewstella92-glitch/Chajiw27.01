import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { callTextLLM } from "../../../lib/llm";
import { createMeter, noteCacheHit, BudgetError, budgetErrorResponse } from "../../../lib/ai-budget";

const WORD_CACHE_VERSION = "word-v3";

function getCacheClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function POST(req) {
  const m = createMeter(req, "breakdown");
  let reserved = false;
  try {
    const body = await req.json();
    const hanzi = typeof body?.hanzi === "string" ? body.hanzi.normalize("NFKC").trim() : "";
    const pinyin = typeof body?.pinyin === "string" ? body.pinyin.trim() : "";
    if (!hanzi) return NextResponse.json({ error: "missing hanzi" }, { status: 400 });
    if (hanzi.length > 32) return NextResponse.json({ error: "word too long" }, { status: 413 });

    const cache = getCacheClient();
    if (cache) {
      try {
        const { data, error } = await cache.from("juzi_word_insights_cache").select("breakdown")
          .eq("hanzi", hanzi).eq("analysis_version", WORD_CACHE_VERSION).maybeSingle();
        if (!error && data?.breakdown) {
          await noteCacheHit();
          return NextResponse.json(data.breakdown, { headers: { "X-Juzi-Word-Cache": "HIT" } });
        }
      } catch (err) { console.warn("Juzi word cache read failed:", err?.message || err); }
    }

    const prompt = [
      `วิเคราะห์คำจีน: "${hanzi}" (pinyin: ${pinyin || "ไม่ทราบ"}) เพื่อทำหน้ารายละเอียดคำศัพท์ภาษาไทย`,
      "",
      "ส่งข้อมูลระดับคำ (wordInfo) ดังนี้:",
      "- meaningNuance: อธิบายความหมายหลัก นัย/อารมณ์ของคำ และความต่างจากการแปลตรงตัว เป็นภาษาไทย",
      "- formation: อธิบายโครงสร้างหรือวิธีประกอบคำ เช่น คำประสม/ความสัมพันธ์ของตัวอักษร หากอธิบายได้",
      "- origin: ที่มาทางประวัติศาสตร์/รากศัพท์ เฉพาะเมื่อเป็นข้อมูลที่รู้จักและมั่นใจจริง หากไม่มั่นใจให้ null ห้ามแต่งเรื่อง",
      "- usage: บอกสถานการณ์และระดับภาษา (ทางการ/ทั่วไป/ภาษาพูด) ที่เหมาะกับการใช้",
      "- examples: ตัวอย่างประโยคจีนที่เป็นธรรมชาติ 2 ประโยค พร้อม pinyin และคำแปลไทย",
      "- collocations: คำหรือวลีที่มักใช้ร่วมกัน 3-5 รายการ พร้อม pinyin และความหมายไทย",
      "- similarWords: คำใกล้เคียง 2-3 คำ พร้อมอธิบายความต่างสั้นๆ ถ้าไม่มีให้ []",
      "",
      "สำหรับตัวอักษรจีนแต่ละตัวในคำนี้:",
      "1) components: แยกส่วนประกอบ พร้อมพินอินและความหมายไทย ถ้าแยกต่อไม่ได้ให้ []",
      "2) radical: ระบุ 部首 พร้อมความหมายไทย ถ้าไม่แน่ใจให้ null ห้ามเดา",
      "3) strokeCount: จำนวนขีดเป็นตัวเลข ถ้าไม่แน่ใจให้ null",
      "4) memoryTip: เทคนิคช่วยจำจากรูปร่าง/ส่วนประกอบ ห้ามอ้างเป็นรากศัพท์ทางประวัติศาสตร์หากไม่มีหลักฐาน",
      "5) related: คำจีนอื่นที่มีตัวอักษรนี้เป็นส่วนประกอบ 4-6 คำ พร้อม pinyin และความหมายไทย",
      "ห้ามสร้างประวัติคำหรือข้อเท็จจริงที่ไม่มั่นใจ หากข้อมูลที่มาของคำไม่ชัดให้ส่ง null",
      "ตอบ JSON เท่านั้น รูปแบบ:",
      JSON.stringify({
        wordInfo: {
          meaningNuance: "ความหมายและนัยของคำ",
          formation: "โครงสร้างคำ",
          origin: null,
          usage: "บริบทและระดับภาษา",
          examples: [{ hanzi: "你好。", pinyin: "Nǐ hǎo.", meaning: "สวัสดี" }],
          collocations: [{ hanzi: "你好", pinyin: "nǐ hǎo", meaning: "สวัสดี" }],
          similarWords: [{ hanzi: "您好", pinyin: "nín hǎo", meaning: "สวัสดี (สุภาพกว่า)" }]
        },
        chars: [{
          hanzi: "字", pinyin: "zì", meaning: "ตัวอักษร",
          radical: { hanzi: "子", meaning: "ลูก" }, strokeCount: 6,
          memoryTip: "จำจากส่วนประกอบ…",
          components: [{ hanzi: "子", pinyin: "zǐ", meaning: "ลูก" }],
          related: [{ hanzi: "名字", pinyin: "míngzi", meaning: "ชื่อ" }]
        }]
      })
    ].join("\n");
    await m.begin();
    reserved = true;
    const parsed = await callTextLLM(prompt, m.meter);
    if (!parsed || !Array.isArray(parsed.chars)) throw new Error("รูปแบบข้อมูลคำศัพท์ไม่ถูกต้อง");

    if (cache) {
      try {
        const { error } = await cache.from("juzi_word_insights_cache").insert({ hanzi, pinyin, breakdown: parsed, analysis_version: WORD_CACHE_VERSION });
        if (error && error.code !== "23505") console.warn("Juzi word cache write failed:", error.message);
      } catch (err) { console.warn("Juzi word cache write failed:", err?.message || err); }
    }
    await m.finish(true);
    return NextResponse.json(parsed, { headers: { "X-Juzi-Word-Cache": "MISS" } });
  } catch (e) {
    if (reserved) await m.finish(false);
    if (e instanceof BudgetError) return budgetErrorResponse(NextResponse, e);
    return NextResponse.json({ error: String(e.message || e) }, { status: 500 });
  }
}
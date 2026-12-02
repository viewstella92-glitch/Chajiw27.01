import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { callTextLLM } from "../../../lib/llm";

const WORD_CACHE_VERSION = "word-v2";

function getCacheClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function POST(req) {
  try {
    const body = await req.json();
    const hanzi = typeof body?.hanzi === "string" ? body.hanzi.normalize("NFKC").trim() : "";
    const pinyin = typeof body?.pinyin === "string" ? body.pinyin.trim() : "";
    if (!hanzi) return NextResponse.json({ error: "missing hanzi" }, { status: 400 });
    if (hanzi.length > 32) return NextResponse.json({ error: "word too long" }, { status: 413 });

    const cache = getCacheClient();
    if (cache) {
      try {
        const { data, error } = await cache.from("juzi_word_cache").select("breakdown")
          .eq("hanzi", hanzi).eq("analysis_version", WORD_CACHE_VERSION).maybeSingle();
        if (!error && data?.breakdown) return NextResponse.json(data.breakdown, { headers: { "X-Juzi-Word-Cache": "HIT" } });
      } catch (err) { console.warn("Juzi word cache read failed:", err?.message || err); }
    }

    const prompt = [
      `สำหรับคำจีนนี้: "${hanzi}" (pinyin รวม: ${pinyin || "ไม่ทราบ"})`,
      "",
      "ทำ 2 อย่างพร้อมกัน สำหรับตัวอักษรจีนแต่ละตัวในคำนี้ (ทีละตัว):",
      "1) แยกส่วนประกอบของตัวอักษร พร้อมพินอินและความหมายไทย ถ้าแยกต่อไม่ได้ให้ components เป็น []",
      "2) ระบุ radical (部首) ของอักษรแต่ละตัว พร้อมความหมายไทย ถ้าไม่แน่ใจให้ใส่ null ห้ามเดา",
      "3) ระบุจำนวนขีด strokeCount เป็นตัวเลข ถ้าไม่แน่ใจให้ใส่ null",
      "4) เขียน memoryTip ภาษาไทยเป็นเทคนิคช่วยจำจากรูปร่าง/ส่วนประกอบ โดยห้ามอ้างว่าเป็นรากศัพท์ทางประวัติศาสตร์หากไม่มีหลักฐาน",
      `2) หาคำจีนอื่นที่มีตัวอักษรนี้เป็นส่วนประกอบ 4-6 คำ (ไม่รวม "${hanzi}") พร้อมพินอินและความหมายไทย`,
      "ตอบ JSON เท่านั้น รูปแบบ:",
      JSON.stringify({ chars: [{ hanzi: "字", pinyin: "zì", meaning: "ตัวอักษร", radical: { hanzi: "子", meaning: "ลูก" }, strokeCount: 6, memoryTip: "จำจากส่วนประกอบ…", components: [{ hanzi: "子", pinyin: "zǐ", meaning: "ลูก" }], related: [{ hanzi: "名字", pinyin: "míngzi", meaning: "ชื่อ" }] }] })
    ].join("\n");
    const parsed = await callTextLLM(prompt);
    if (!parsed || !Array.isArray(parsed.chars)) throw new Error("รูปแบบข้อมูลคำศัพท์ไม่ถูกต้อง");

    if (cache) {
      try {
        const { error } = await cache.from("juzi_word_cache").insert({ hanzi, pinyin, breakdown: parsed, analysis_version: WORD_CACHE_VERSION });
        if (error && error.code !== "23505") console.warn("Juzi word cache write failed:", error.message);
      } catch (err) { console.warn("Juzi word cache write failed:", err?.message || err); }
    }
    return NextResponse.json(parsed, { headers: { "X-Juzi-Word-Cache": "MISS" } });
  } catch (e) {
    return NextResponse.json({ error: String(e.message || e) }, { status: 500 });
  }
}
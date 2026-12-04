import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const ISSUES = new Set(["pinyin", "meaning", "segmentation", "example", "translation", "other"]);

function clip(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(req) {
  try {
    const body = await req.json();
    const sentence = clip(body?.sentence, 2000);
    const issue = clip(body?.issue, 20);
    if (!sentence || !ISSUES.has(issue)) {
      return NextResponse.json({ error: "ข้อมูลไม่ครบ" }, { status: 400 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) {
      return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
    }
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

    // Keep only a small snapshot of what the learner saw.
    let shown = null;
    if (body?.shown && typeof body.shown === "object") {
      const text = JSON.stringify(body.shown);
      if (text.length <= 4000) shown = body.shown;
    }

    const { error } = await db.from("juzi_reports").insert({
      sentence,
      word: clip(body?.word, 60) || null,
      issue,
      note: clip(body?.note, 500) || null,
      shown,
    });
    if (error) {
      console.warn("Juzi report insert failed:", error.message);
      return NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: "ส่งไม่สำเร็จ" }, { status: 500 });
  }
}

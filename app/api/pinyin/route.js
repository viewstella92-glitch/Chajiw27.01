import { NextResponse } from "next/server";

const PHRASE_FALLBACKS = {
  "wo bu mingbai": ["我不明白"],
  "wo bu dong": ["我不懂"],
  "ni hao": ["你好"],
  "ni hao ma": ["你好吗"],
  "wo ai ni": ["我爱你"],
  "wo shi": ["我是"],
  "wo yao": ["我要"],
  "wo xiang": ["我想"],
  "xie xie": ["谢谢"],
  "dui bu qi": ["对不起"],
  "mei guan xi": ["没关系"],
  "zai jian": ["再见"],
  "zao shang hao": ["早上好"],
  "wan an": ["晚安"],
  "qing wen": ["请问"],
  "wo zai xue xi zhong wen": ["我在学习中文"],
};

function fallbackCandidates(text) {
  const normalized = text.toLowerCase().replace(/\\s+/g, " ").trim();
  return PHRASE_FALLBACKS[normalized] || [];
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const text = (searchParams.get("text") || "").trim();

  if (!text || text.length > 80 || !/^[a-zA-ZüÜāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ\s']+$/.test(text)) {
    return NextResponse.json({ candidates: [], error: "กรุณาพิมพ์ Pinyin ด้วยตัวอักษรภาษาอังกฤษ" }, { status: 400 });
  }

  try {
    const endpoint = new URL("https://inputtools.google.com/request");
    endpoint.searchParams.set("text", text);
    endpoint.searchParams.set("itc", "zh-t-i0-pinyin");
    endpoint.searchParams.set("num", "8");
    endpoint.searchParams.set("cp", "0");
    endpoint.searchParams.set("cs", "1");
    endpoint.searchParams.set("ie", "utf-8");
    endpoint.searchParams.set("oe", "utf-8");
    endpoint.searchParams.set("app", "demopage");

    const response = await fetch(endpoint.toString(), {
      headers: { "User-Agent": "Juzi-Chinese-Learning-App/1.0" },
      signal: AbortSignal.timeout(7000),
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Pinyin service unavailable");

    const payload = await response.json();
    const rows = Array.isArray(payload) && payload[0] === "SUCCESS" && Array.isArray(payload[1])
      ? payload[1]
      : [];
    const remoteCandidates = rows.flatMap((row) => Array.isArray(row?.[1]) ? row[1] : [])
      .filter((item) => typeof item === "string" && item.length > 0 && item.length <= 80);
    const candidates = [...new Set([...remoteCandidates, ...fallbackCandidates(text)])].slice(0, 8);

    return NextResponse.json({ candidates, source: remoteCandidates.length ? "google" : "local-fallback" });
  } catch {
    const candidates = fallbackCandidates(text);
    if (candidates.length) return NextResponse.json({ candidates, source: "local-fallback" });
    return NextResponse.json(
      { candidates: [], error: "ระบบแปลง Pinyin ขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้ง" },
      { status: 502 }
    );
  }
}

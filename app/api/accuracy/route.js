import { NextResponse } from "next/server";
import { analyzeSentence, pinyinOf } from "../../../lib/analyze";
import { parseSeg, scoreSeg, scorePinyin, pipelinePinyin } from "../../../lib/accuracy";
import { SEG, PINYIN } from "../../../lib/data/accuracy-set";
import hskDict from "../../../lib/data/hsk-dict.json";
import { POST as segmentPOST } from "../segment/route";
import { createClient } from "@supabase/supabase-js";
import { serverClient } from "../../../lib/supabase-server";

// Accuracy test for the sentence analysis (opened from /lab/accuracy).
//   ?part=pinyin             all pinyin tests at once (no AI, free)
//   ?part=seg&from=0&n=4     a batch of segmentation tests (calls the AI)
// Results skip the shared cache in both directions, so they measure fresh AI
// output. Off on the production site so visitors cannot spend the AI quota.

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req) {
  if (process.env.VERCEL_ENV === "production") {
    return NextResponse.json({ error: "not available on production" }, { status: 404 });
  }
  const { searchParams } = new URL(req.url);
  const part = searchParams.get("part");

  if (part === "pinyin") {
    const results = PINYIN.map((item) => {
      try {
        return scorePinyin(item, pipelinePinyin(item, pinyinOf, hskDict));
      } catch (e) {
        return { sentence: item.s.replace(/\s/g, ""), ok: false, errors: [{ note: String(e.message || e) }], soft: [] };
      }
    });
    return NextResponse.json({ total: PINYIN.length, results });
  }

  if (part === "seg") {
    const from = Math.max(0, parseInt(searchParams.get("from") || "0", 10) || 0);
    const n = Math.min(6, Math.max(1, parseInt(searchParams.get("n") || "2", 10) || 2));
    const batch = SEG.slice(from, from + n);
    const results = await Promise.all(
      batch.map(async (item) => {
        const { sentence } = parseSeg(item.s);
        const started = Date.now();
        try {
          const meter = { in: 0, out: 0, calls: 0, model: null };
          const { analysis } = await analyzeSentence(sentence, { readCache: false, writeCache: false, meter });
          return { ...scoreSeg(item, analysis.words), ms: Date.now() - started, check: analysis.quality?.segmentation, tokensIn: meter.in, tokensOut: meter.out, model: meter.model };
        } catch (e) {
          return { sentence, trap: item.trap || null, ok: false, failed: true, errors: [{ type: "error", note: String(e.message || e) }], ms: Date.now() - started };
        }
      })
    );
    return NextResponse.json({ total: SEG.length, from, next: from + batch.length < SEG.length ? from + batch.length : null, results });
  }

  // ?part=gate&text=…&device=… sends one request through the real /api/segment
  // route (credits, cache, usage log) so the whole path can be checked.
  if (part === "gate") {
    const text = (searchParams.get("text") || "").slice(0, 100);
    const device = (searchParams.get("device") || "gate-test-device-0001").slice(0, 64);
    const res = await segmentPOST(
      new Request("http://local/api/segment", {
        method: "POST",
        headers: { "content-type": "application/json", "x-device-id": device },
        body: JSON.stringify({ text }),
      })
    );
    const body = await res.json();
    return NextResponse.json({
      status: res.status,
      cache: res.headers.get("X-Juzi-Analysis-Cache"),
      error: body.error || null,
      code: body.code || null,
      words: Array.isArray(body.words) ? body.words.map((w) => w.hanzi).join(" / ") : null,
    });
  }

  // ?part=cachecheck&text=… runs the shared-cache lookup two ways and shows
  // both: a plain client (as the app used before) and the no-store client.
  if (part === "cachecheck") {
    const text = (searchParams.get("text") || "").normalize("NFKC").trim();
    const look = async (db) => {
      const { data, error, status } = await db
        .from("juzi_sentence_cache").select("analysis").eq("normalized_text", text).eq("analysis_version", "seg-v4").maybeSingle();
      return { found: Boolean(data?.analysis), status, error: error ? error.message : null };
    };
    const plain = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    return NextResponse.json({ plainClient: await look(plain), noStoreClient: await look(serverClient()) });
  }

  return NextResponse.json({ error: "use ?part=pinyin, ?part=seg, ?part=gate or ?part=cachecheck" }, { status: 400 });
}

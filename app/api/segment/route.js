import { NextResponse } from "next/server";
import { analyzeSentence, MAX_SENTENCE_LENGTH } from "../../../lib/analyze";
import { createMeter, noteCacheHit, BudgetError, budgetErrorResponse } from "../../../lib/ai-budget";

export async function POST(req) {
  const m = createMeter(req, "segment");
  let reserved = false;
  try {
    const body = await req.json();
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (!text) {
      return NextResponse.json({ error: "missing text" }, { status: 400 });
    }
    if (text.length > MAX_SENTENCE_LENGTH) {
      return NextResponse.json({ error: "sentence too long" }, { status: 413 });
    }

    const { analysis, cache } = await analyzeSentence(text, {
      meter: m.meter,
      // Called only when the shared cache missed and the AI must run.
      beforeAI: async () => {
        await m.begin();
        reserved = true;
      },
    });
    if (cache === "HIT") await noteCacheHit();
    else await m.finish(true);
    return NextResponse.json(analysis, {
      headers: { "X-Juzi-Analysis-Cache": cache },
    });
  } catch (e) {
    if (reserved) await m.finish(false);
    if (e instanceof BudgetError) return budgetErrorResponse(NextResponse, e);
    return NextResponse.json({ error: String(e.message || e) }, { status: 500 });
  }
}

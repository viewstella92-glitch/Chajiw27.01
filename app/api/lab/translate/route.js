import { NextResponse } from "next/server";
import hskDict from "../../../../lib/data/hsk-dict.json";
import { loadDict, pickReading, partsOf } from "../../../../lib/char-data";
import { serverClient, usingSecretKey } from "../../../../lib/supabase-server";

// One-time translation of the dictionary into a learner language (table gloss).
// Preview only. Each call translates a few batches and reports progress; call
// it again until "left" is 0.
//   GET /api/lab/translate?kind=word|char&lang=th
// kind=char also writes kind=hint (how a picture/meaning character was built).

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const LANG_NAMES = { th: "Thai" };
const MODELS = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-flash-latest"];
const BATCH = { word: 60, char: 30 };
const PARALLEL = 3;

async function existingKeys(db, lang, kind) {
  const keys = new Set();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("gloss").select("key").eq("lang", lang).eq("kind", kind).range(from, from + 999);
    if (error) throw error;
    (data || []).forEach((r) => keys.add(r.key));
    if (!data || data.length < 1000) break;
  }
  return keys;
}

async function allItems(kind) {
  if (kind === "word") {
    return Object.entries(hskDict).map(([w, [, , readings]]) => {
      const r = pickReading(readings);
      return { k: w, py: r.pinyin, en: r.en };
    }).filter((x) => x.en);
  }
  const dict = await loadDict();
  const set = new Set();
  for (const w of Object.keys(hskDict)) for (const c of w) set.add(c);
  for (const c of [...set]) {
    const e = dict.get(c);
    if (!e) continue;
    partsOf(e.decomposition).forEach((p) => set.add(p));
    if (e.radical) set.add(e.radical);
  }
  const out = [];
  for (const c of set) {
    const e = dict.get(c);
    if (!e || !/\p{Script=Han}|[⺀-⿟㇀-㇯]/u.test(c)) continue;
    const ety = e.etymology;
    const needHint = ety && (ety.type === "ideographic" || ety.type === "pictographic") && ety.hint;
    out.push({ k: c, py: (e.pinyin || [])[0] || "", en: e.definition || "", hint: needHint ? ety.hint : "" });
  }
  return out;
}

function prompt(kind, lang, items) {
  const L = LANG_NAMES[lang];
  if (kind === "word") {
    return [
      `Translate these Chinese dictionary entries into ${L} for beginners learning Chinese.`,
      `Rules: give the 1-3 most common everyday meanings, natural ${L}, short, separated by "; ".`,
      "Do not include place or person names unless that is the only meaning. Do not add pinyin or explanations.",
      'Return JSON only: {"items":[{"k":"<the Chinese word exactly as given>","t":"<translation>"}]} with one item per input.',
      "",
      ...items.map((x) => `${x.k} | ${x.py} | ${x.en}`),
    ].join("\n");
  }
  return [
    `For each Chinese character or component, write in ${L} for beginners:`,
    `- "t": its core meaning in 1-3 short words (as a component inside other characters if it is a component form such as 氵 or 扌).`,
    `- "h": only if a hint is given, one short ${L} sentence explaining how the character's shape shows its meaning, based on the hint. Otherwise "".`,
    "Do not invent history beyond the hint.",
    'Return JSON only: {"items":[{"k":"<character exactly as given>","t":"...","h":"..."}]} with one item per input.',
    "",
    ...items.map((x) => `${x.k} | ${x.py} | ${x.en}${x.hint ? ` | hint: ${x.hint}` : ""}`),
  ].join("\n");
}

async function gemini(text) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("missing GEMINI_API_KEY");
  let last;
  const errs = [];
  for (const model of MODELS) {
    let r;
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
      signal: AbortSignal.timeout(40000),
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2, thinkingConfig: { thinkingBudget: 0 } },
      }),
      });
    } catch (e) {
      errs.push(`${model} timeout: ${e?.message || e}`);
      last = new Error(errs.join(" | "));
      break; // no time left for another model in this call
    }
    if (!r.ok) {
      last = new Error(`${model} ${r.status}: ${(await r.text()).slice(0, 160)}`);
      errs.push(last.message);
      if (r.status === 404 || r.status === 429 || r.status >= 500 || r.status === 400) continue;
      throw last;
    }
    const data = await r.json();
    const raw = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
    return { model, json: JSON.parse(raw.replace(/```json|```/g, "").trim()) };
  }
  throw new Error(errs.join(" | ") || "no model");
}

async function runBatch(db, kind, lang, items) {
  const { model, json } = await gemini(prompt(kind, lang, items));
  const wanted = new Set(items.map((x) => x.k));
  const hinted = new Set(items.filter((x) => x.hint).map((x) => x.k));
  const rows = [];
  for (const it of json?.items || []) {
    const k = String(it?.k || "").trim();
    const t = String(it?.t || "").trim().slice(0, 400);
    if (!wanted.has(k) || !t) continue;
    rows.push({ lang, kind, key: k, text: t, source: "ai:" + model });
    const h = String(it?.h || "").trim().slice(0, 400);
    if (kind === "char" && hinted.has(k) && h) rows.push({ lang, kind: "hint", key: k, text: h, source: "ai:" + model });
  }
  if (rows.length) {
    const { error } = await db.from("gloss").upsert(rows, { onConflict: "lang,kind,key", ignoreDuplicates: true });
    if (error) throw error;
  }
  return { asked: items.length, saved: rows.filter((r) => r.kind === kind).length, model };
}

export async function GET(req) {
  try {
    return await handle(req);
  } catch (e) {
    return NextResponse.json({ error: String(e?.message || e).slice(0, 500), stage: e?.stage || null }, { status: 500 });
  }
}

async function handle(req) {
  if (process.env.VERCEL_ENV === "production") return NextResponse.json({ error: "not available" }, { status: 404 });
  const sp = new URL(req.url).searchParams;
  const kind = sp.get("kind") === "char" ? "char" : "word";
  const lang = LANG_NAMES[sp.get("lang")] ? sp.get("lang") : "th";
  const db = serverClient();
  if (!db || !usingSecretKey()) return NextResponse.json({ error: "SUPABASE_SECRET_KEY is missing or not a complete key" }, { status: 503 });

  const done = await existingKeys(db, lang, kind);
  const todo = (await allItems(kind)).filter((x) => !done.has(x.k));
  const size = BATCH[kind];
  const batches = [];
  for (let i = 0; i < PARALLEL && i * size < todo.length; i++) batches.push(todo.slice(i * size, (i + 1) * size));
  const results = await Promise.allSettled(batches.map((b) => runBatch(db, kind, lang, b)));
  const saved = results.reduce((n, r) => n + (r.status === "fulfilled" ? r.value.saved : 0), 0);
  return NextResponse.json({
    kind, lang,
    total: done.size + todo.length,
    done: done.size + saved,
    left: todo.length - saved,
    batches: results.map((r) => (r.status === "fulfilled" ? r.value : { error: String(r.reason?.message || r.reason).slice(0, 300) })),
  });
}

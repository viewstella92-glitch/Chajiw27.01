// Shared helper for text-only JSON generation, used by /api/segment and
// /api/breakdown. Uses Groq exclusively — this keeps 100% of the Gemini
// free quota reserved for /api/recognize (handwriting), which is the only
// feature that needs Gemini's vision support.
//
// A couple of Groq models are tried in order in case one is retired or its
// quota is exhausted — each Groq model has its own separate rate-limit
// bucket, so this alone buys some extra headroom even within Groq.

const GROQ_MODEL_CANDIDATES = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"];

// jsonMode: ask Groq to enforce JSON. Groq sometimes rejects its own output
// with 400 json_validate_failed; the retry then asks for plain text and the
// JSON object is cut out of the reply here instead.
async function tryGroq(prompt, model, { withTemperature = true, jsonMode = true, meter = null } = {}) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return { ok: false, error: new Error("missing GROQ_API_KEY on server") };

  try {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: prompt }],
        ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
        // Low temperature: the same sentence should get the same analysis.
        ...(withTemperature ? { temperature: 0.1 } : {}),
      }),
    });
    if (!r.ok) {
      const errText = await r.text();
      if (withTemperature && r.status === 400 && /temperature/i.test(errText)) {
        return tryGroq(prompt, model, { withTemperature: false, jsonMode, meter });
      }
      const waitMatch = errText.match(/try again in ([\d.]+)s/i);
      return {
        ok: false,
        error: new Error(`Groq error ${r.status}: ${errText}`),
        status: r.status,
        badJson: r.status === 400 && /json_validate_failed/.test(errText),
        retryAfter: waitMatch ? parseFloat(waitMatch[1]) : null,
      };
    }
    const data = await r.json();
    // Real token numbers from Groq, for the usage log (lib/ai-budget.js).
    if (meter) {
      meter.in += Number(data?.usage?.prompt_tokens) || 0;
      meter.out += Number(data?.usage?.completion_tokens) || 0;
      meter.calls += 1;
      meter.model = model;
    }
    const raw = data?.choices?.[0]?.message?.content || "";
    return { ok: true, data: parseJsonReply(raw) };
  } catch (e) {
    return { ok: false, error: e };
  }
}

function parseJsonReply(raw) {
  const clean = String(raw).replace(/```json|```/g, "").trim();
  try {
    return JSON.parse(clean);
  } catch {
    const start = clean.indexOf("{");
    const end = clean.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(clean.slice(start, end + 1));
    throw new Error("AI ตอบกลับไม่ใช่ JSON");
  }
}

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
const MAX_WAIT_SECONDS = 12;

// Calls Groq only. For each model: a broken-JSON reply is retried once in
// plain-text mode; a real error (auth, bad request) stops; a rate limit or a
// retired model moves on to the next model. If every model is only
// rate-limited for a few seconds, waits once and tries again.
export async function callTextLLM(prompt, meter = null) {
  let lastError = null;
  for (let round = 0; round < 2; round++) {
    let shortestWait = null;
    for (const model of GROQ_MODEL_CANDIDATES) {
      let result = await tryGroq(prompt, model, { meter });
      if (!result.ok && result.badJson) result = await tryGroq(prompt, model, { jsonMode: false, meter });
      if (result.ok) return result.data;
      lastError = result.error;
      if (result.status === 429 && result.retryAfter != null) {
        shortestWait = shortestWait == null ? result.retryAfter : Math.min(shortestWait, result.retryAfter);
      }
      if (result.status && result.status !== 404 && result.status !== 429 && !result.badJson) {
        // a real error (bad request, auth failure, etc.) — no point trying
        // the next model, it'll fail the same way
        throw lastError;
      }
    }
    if (shortestWait == null || shortestWait > MAX_WAIT_SECONDS) break;
    await sleep(Math.ceil(shortestWait * 1000) + 300);
  }
  if (lastError && /\b429\b/.test(String(lastError.message))) {
    throw new Error("ตอนนี้มีคนใช้เยอะ กรุณาลองใหม่ในอีกสักครู่");
  }
  throw lastError || new Error("all Groq model candidates failed");
}

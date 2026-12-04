// AI credits: every AI call is reserved before it runs and settled afterwards
// with the real token numbers (tables and functions: supabase/ai_budget.sql).
//
// - Answers from the shared cache never reach this file's reserve step.
// - A device has a daily credit limit; the whole app has a daily limit too.
// - Limits are only enforced when AI_ENFORCE_LIMITS=1. Otherwise usage is
//   counted and logged but nothing is blocked, so you can look at real numbers
//   first and then switch limits on.
// - If the database cannot be reached, the call goes ahead (fails open).
//
// Environment variables (all optional):
//   AI_ENFORCE_LIMITS=1          turn limits on
//   AI_DAILY_CREDITS=10          credits per device per day (Thailand time)
//   AI_GLOBAL_DAILY_CREDITS=2000 credits for everyone together per day
import { serverClient, verifiedUser } from "./supabase-server";
import { createHash } from "node:crypto";

// What each kind of call costs, in credits (1 credit ≈ one sentence analysis).
export const AI_COSTS = { segment: 1, breakdown: 1, practice: 1, mnemonic: 0.5 };

const MESSAGES = {
  daily: "วันนี้ใช้การวิเคราะห์ด้วย AI ครบโควตาแล้ว พรุ่งนี้มาใหม่ได้เลย ระหว่างนี้ทบทวนคำที่บันทึกไว้ได้ตามปกติ",
  global: "ตอนนี้มีคนใช้เยอะมาก กรุณาลองใหม่ในอีกสักครู่",
  bad_request: "คำขอไม่ถูกต้อง กรุณาลองใหม่",
};

export class BudgetError extends Error {
  constructor(reason) {
    super(MESSAGES[reason] || MESSAGES.global);
    this.name = "BudgetError";
    this.status = reason === "bad_request" ? 400 : 429;
    this.reason = reason;
  }
}

function getClient() {
  return serverClient();
}

function limits() {
  if (process.env.AI_ENFORCE_LIMITS !== "1") return { daily: null, global: null };
  const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : d);
  return { daily: num(process.env.AI_DAILY_CREDITS, 10), global: num(process.env.AI_GLOBAL_DAILY_CREDITS, 2000) };
}

// The app sends a random id kept on the device. Without one, fall back to a
// short hash of the network address so the request still counts somewhere.
export function deviceIdFrom(req) {
  const header = req.headers.get("x-device-id") || "";
  if (/^[A-Za-z0-9_-]{16,64}$/.test(header)) return header;
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  return "ip-" + createHash("sha256").update(ip).digest("hex").slice(0, 24);
}

// Credits belong to a verified account when the browser sends a valid sign-in
// token (a device id is something a user can invent; an account is checked by
// Supabase Auth). Without a valid token the request falls back to the device id.
export async function identityFrom(req) {
  const user = await verifiedUser(req);
  return user ? "u-" + user.id : deviceIdFrom(req);
}

// One metered AI call:
//   const m = createMeter(req, "segment");
//   await m.begin();            // reserves credits; throws BudgetError at the limit
//   ...call callTextLLM(prompt, m.meter)...
//   await m.finish(true);       // or finish(false) if it failed
export function createMeter(req, kind) {
  const meter = { in: 0, out: 0, calls: 0, model: null };
  let ticket = null;
  let startedAt = 0;
  const db = getClient();

  return {
    meter,
    async begin() {
      startedAt = Date.now();
      if (!db) return;
      const { daily, global } = limits();
      let result;
      try {
        const { data, error } = await db.rpc("ai_reserve", {
          p_device: await identityFrom(req),
          p_kind: kind,
          p_cost: AI_COSTS[kind] || 1,
          p_daily_limit: daily,
          p_global_limit: global,
        });
        if (error) throw error;
        result = data;
      } catch (e) {
        console.warn("AI credit reserve failed, continuing:", e?.message || e);
        return; // fail open
      }
      if (!result?.allowed) throw new BudgetError(result?.reason || "global");
      ticket = result.ticket;
    },
    async finish(ok) {
      if (!db || !ticket) return;
      const id = ticket;
      ticket = null;
      try {
        // No tokens spent and the call failed: give the credits back.
        const refund = !ok && meter.calls === 0;
        await db.rpc("ai_settle", {
          p_ticket: id,
          p_ok: Boolean(ok),
          p_model: meter.model || "",
          p_in: meter.in,
          p_out: meter.out,
          p_ms: Date.now() - startedAt,
          p_refund: refund,
        });
      } catch (e) {
        console.warn("AI usage settle failed:", e?.message || e);
      }
    },
  };
}

// Count an answer served from the shared cache (so the log shows the hit rate).
export async function noteCacheHit() {
  const db = getClient();
  if (!db) return;
  try {
    await db.rpc("ai_cache_hit");
  } catch {}
}

// Standard JSON error for a route.
export function budgetErrorResponse(NextResponse, e) {
  return NextResponse.json({ error: e.message, code: "ai_limit", reason: e.reason }, { status: e.status });
}

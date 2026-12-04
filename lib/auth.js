// Accounts. A visitor is signed in anonymously the first time (no sign-up, so
// the first minute of the app stays instant). Later they can attach an email
// or a Google account to the same user, and the data stays with them.
// Anonymous accounts cannot be recovered after clearing the browser, which is
// why the app invites people to attach an email.
import { supabase } from "./supabase-browser";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
let pending = null;

// Invisible Cloudflare Turnstile check, used only for creating anonymous
// accounts. Returns "" when no site key is configured.
async function captchaToken() {
  if (!TURNSTILE_SITE_KEY || typeof window === "undefined") return "";
  if (!window.turnstile) {
    await new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.onload = resolve;
      s.onerror = resolve;
      document.head.appendChild(s);
    });
  }
  if (!window.turnstile) return "";
  return new Promise((resolve) => {
    const holder = document.createElement("div");
    holder.style.display = "none";
    document.body.appendChild(holder);
    const done = (token) => { try { window.turnstile.remove(id); } catch {} holder.remove(); resolve(token || ""); };
    const id = window.turnstile.render(holder, {
      sitekey: TURNSTILE_SITE_KEY,
      size: "invisible",
      callback: done,
      "error-callback": () => done(""),
      "timeout-callback": () => done(""),
    });
    setTimeout(() => done(""), 15000);
  });
}

// Returns the current session, creating an anonymous one if there is none.
// Returns null when accounts are unavailable (the app then works on this
// device only, and AI calls are counted by device).
export function ensureSession() {
  if (!supabase) return Promise.resolve(null);
  if (pending) return pending;
  pending = (async () => {
    try {
      const { data } = await supabase.auth.getSession();
      if (data?.session) return data.session;
      const captchaTokenValue = await captchaToken();
      const { data: created, error } = await supabase.auth.signInAnonymously(
        captchaTokenValue ? { options: { captchaToken: captchaTokenValue } } : undefined
      );
      if (error) throw error;
      return created.session;
    } catch (e) {
      console.warn("Account sign-in unavailable:", e?.message || e);
      return null;
    } finally {
      setTimeout(() => { pending = null; }, 0);
    }
  })();
  return pending;
}

export async function accessToken() {
  if (!supabase) return "";
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || "";
  } catch {
    return "";
  }
}

// What the settings screen shows.
export async function accountInfo() {
  const session = await ensureSession();
  const user = session?.user;
  if (!user) return { state: "none" };
  return { state: user.is_anonymous ? "guest" : "member", email: user.email || "", id: user.id };
}

const origin = () => (typeof window !== "undefined" ? window.location.origin : undefined);

// Attach an email to the guest account (a confirmation link is sent). If that
// email already belongs to someone, send a sign-in link instead.
export async function sendEmailLink(email) {
  const session = await ensureSession();
  const clean = String(email || "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(clean)) return { ok: false, message: "อีเมลไม่ถูกต้อง" };
  if (session?.user?.is_anonymous) {
    const { error } = await supabase.auth.updateUser({ email: clean }, { emailRedirectTo: origin() });
    if (!error) return { ok: true, message: "ส่งลิงก์ยืนยันไปที่อีเมลแล้ว กดลิงก์ในอีเมลเพื่อบันทึกบัญชี" };
    if (!/already|registered|exists/i.test(error.message || "")) return { ok: false, message: "ส่งลิงก์ไม่สำเร็จ ลองใหม่อีกครั้ง" };
  }
  const { error } = await supabase.auth.signInWithOtp({ email: clean, options: { emailRedirectTo: origin(), shouldCreateUser: !session } });
  if (error) return { ok: false, message: "ส่งลิงก์ไม่สำเร็จ ลองใหม่อีกครั้ง" };
  return { ok: true, message: "ส่งลิงก์เข้าสู่ระบบไปที่อีเมลแล้ว" };
}

export async function continueWithGoogle() {
  const session = await ensureSession();
  const options = { redirectTo: origin() };
  const { error } = session?.user?.is_anonymous
    ? await supabase.auth.linkIdentity({ provider: "google", options })
    : await supabase.auth.signInWithOAuth({ provider: "google", options });
  if (error) {
    // That Google account already has a user: sign in to it instead.
    const second = await supabase.auth.signInWithOAuth({ provider: "google", options });
    if (second.error) return { ok: false, message: "เชื่อมต่อ Google ไม่สำเร็จ" };
  }
  return { ok: true };
}

export async function signOut() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

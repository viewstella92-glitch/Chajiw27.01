// Chinese text-to-speech through the browser (Web Speech API), shared by all pages.
// Picks a real Chinese voice when the device has one, works around common
// browser quirks, and tells the app when no Chinese voice is installed.

const PREFERRED = ["zh-CN", "cmn-Hans-CN", "zh-Hans", "cmn-CN", "zh-SG", "zh-TW", "cmn-Hant-TW", "zh-HK", "yue-HK"];
let voicesCache = [];
let currentUtterance = null;

function loadVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const list = window.speechSynthesis.getVoices() || [];
  if (list.length) voicesCache = list;
  return voicesCache;
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  loadVoices();
  try { window.speechSynthesis.addEventListener("voiceschanged", loadVoices); } catch { window.speechSynthesis.onvoiceschanged = loadVoices; }
}

function norm(lang) {
  return String(lang || "").replace("_", "-");
}

// Best Chinese voice: Mandarin (mainland) first, then Taiwan, then Cantonese;
// prefers higher-quality online/"Google"/"Natural" voices when several exist.
export function pickChineseVoice(voices = loadVoices()) {
  const zh = voices.filter((v) => /^(zh|cmn|yue)\b/i.test(norm(v.lang)) || /chinese|mandarin|普通话|國語|中文/i.test(v.name || ""));
  if (!zh.length) return null;
  const rank = (v) => {
    const lang = norm(v.lang).toLowerCase();
    let i = PREFERRED.findIndex((p) => lang === p.toLowerCase());
    if (i < 0) i = lang.startsWith("zh") || lang.startsWith("cmn") ? 5 : 9;
    const quality = /natural|neural|online|google|premium|enhanced/i.test(v.name || "") ? -0.5 : 0;
    return i + quality;
  };
  return [...zh].sort((a, b) => rank(a) - rank(b))[0];
}

export function speechSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance === "function";
}

// Speaks Chinese text. Returns "ok", "no-voice" (spoken with the default voice,
// which may sound wrong or be silent) or "unsupported".
export function speakChinese(text, rate = 0.82) {
  if (!text) return "ok";
  if (!speechSupported()) {
    notify("unsupported");
    return "unsupported";
  }
  const synth = window.speechSynthesis;
  const voices = loadVoices();
  const voice = pickChineseVoice(voices);
  const u = new SpeechSynthesisUtterance(String(text));
  u.lang = voice ? norm(voice.lang) : "zh-CN";
  if (voice) u.voice = voice;
  // Learner's speed setting (ช้า / ปกติ / เร็ว) scales every call.
  let factor = 1;
  try { factor = Number(localStorage.getItem("parseit:speech-rate-factor")) || 1; } catch {}
  u.rate = Math.min(1.4, Math.max(0.45, rate * factor));
  u.pitch = 1;
  // Keep a reference: Chrome can garbage-collect a playing utterance and cut it off.
  currentUtterance = u;
  u.onerror = (e) => {
    const code = e && e.error;
    if (code && code !== "interrupted" && code !== "canceled") notify("error", code);
  };
  try {
    // Must run synchronously inside the tap: iPhone (and some Android browsers)
    // only allow speech that starts directly from a user gesture.
    if (synth.speaking || synth.pending) synth.cancel();
    if (synth.paused) synth.resume();
    synth.speak(u);
  } catch {
    notify("unsupported");
    return "unsupported";
  }
  // Voices are known and none is Chinese: warn once per session.
  if (!voice && voices.length) {
    notify("no-voice");
    return "no-voice";
  }
  return "ok";
}

let warned = false;
function notify(kind, code) {
  if (warned || typeof window === "undefined") return;
  warned = true;
  try { window.dispatchEvent(new CustomEvent("jz-speech-warning", { detail: kind === "error" ? "error:" + code : kind })); } catch {}
}

// What the device offers, for the settings screen and troubleshooting.
export function speechInfo() {
  if (!speechSupported()) return { supported: false, voices: 0, chinese: null };
  const voices = loadVoices();
  const v = pickChineseVoice(voices);
  return { supported: true, voices: voices.length, chinese: v ? `${v.name} (${norm(v.lang)})` : null };
}

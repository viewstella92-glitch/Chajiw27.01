"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Loader2,
  ArrowRight,
  Volume2,
  Star,
  X,
  GitBranch,
  BookMarked,
  Puzzle,
  Type,
  PenLine,
  Undo2,
  Eraser,
  Delete,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Link2,
  LayoutDashboard,
  HelpCircle,
  Check,
  XCircle,
  Scroll,
  Target,
  Search,
  Cloud,
  CloudOff,
  Sprout,
} from "lucide-react";
import { C, PATTERN_TAGS } from "../lib/theme";
import { cloudEnabled, loadCloudData, saveCloudData } from "../lib/cloud";
const PATTERN_LOG_KEY = "parseit:pattern-log";

const TONE_COLORS = { 1: C.seal, 2: C.gold, 3: C.jade, 4: C.indigo, 5: C.muted };
const TONE_LABELS = {
  1: "เสียงที่ 1 · ราบ",
  2: "เสียงที่ 2 · ขึ้น",
  3: "เสียงที่ 3 · หัก",
  4: "เสียงที่ 4 · ตก",
  5: "เสียงเบา",
};
const ROLE_COLORS = {
  "ประธาน": C.indigo,
  "กริยาหลัก": C.seal,
  "กริยาช่วย": "#C9763F",
  "กรรม": C.jade,
  "ส่วนขยาย": C.plum,
  "ขยายเวลา/สถานที่": "#3C7A9E",
  "คำเชื่อม": C.muted,
  "อนุภาค": C.faint,
  "อื่นๆ": C.muted,
};
const CANVAS_SIZE = 260;
const EXAMPLE_SENTENCE = "我明天要去图书馆看书。";
const DAILY_DISCOVERIES = [
  { title: "พูดว่า “ไม่เป็นไร”", hanzi: "没关系", pinyin: "méi guānxi", thai: "ไม่เป็นไร / ไม่ต้องกังวล", note: "ใช้ตอบเมื่อมีคนขอโทษ หรือบอกว่าไม่เป็นไร", example: "没关系，慢慢来。", exampleThai: "ไม่เป็นไร ค่อย ๆ ทำก็ได้" },
  { title: "คำที่ใช้บอกความถี่", hanzi: "经常", pinyin: "jīngcháng", thai: "บ่อย ๆ / เป็นประจำ", note: "วางไว้หน้าคำกริยาเพื่อบอกว่าทำสิ่งนั้นบ่อยแค่ไหน", example: "我经常听中文音乐。", exampleThai: "ฉันฟังเพลงจีนบ่อย ๆ" },
  { title: "ชวนใครสักคนไปด้วยกัน", hanzi: "一起", pinyin: "yìqǐ", thai: "ด้วยกัน", note: "มักวางไว้หน้าคำกริยา เช่น 一起学习 = เรียนด้วยกัน", example: "我们一起学习吧。", exampleThai: "พวกเรามาเรียนด้วยกันเถอะ" },
  { title: "บอกว่ากำลังทำอะไร", hanzi: "正在", pinyin: "zhèngzài", thai: "กำลัง…อยู่", note: "วางหน้าคำกริยาเพื่อเน้นว่าการกระทำนั้นกำลังเกิดขึ้น", example: "我正在看书。", exampleThai: "ฉันกำลังอ่านหนังสืออยู่" },
  { title: "บอกความสามารถ", hanzi: "会", pinyin: "huì", thai: "เป็น / สามารถทำได้ (ทักษะ)", note: "ใช้พูดถึงทักษะที่เรียนรู้หรือทำเป็น เช่น 会说中文", example: "我会说一点中文。", exampleThai: "ฉันพูดภาษาจีนได้นิดหน่อย" },
  { title: "บอกว่าเพิ่งทำเสร็จ", hanzi: "刚刚", pinyin: "gānggāng", thai: "เมื่อกี้ / เพิ่งจะ", note: "ใช้บอกเหตุการณ์ที่เพิ่งเกิดขึ้นไม่นาน", example: "我刚刚到家。", exampleThai: "ฉันเพิ่งถึงบ้านเมื่อกี้" },
  { title: "ชอบทำอะไร", hanzi: "喜欢", pinyin: "xǐhuan", thai: "ชอบ", note: "ตามด้วยคำนามหรือคำกริยา เช่น 喜欢看电影", example: "我喜欢学习中文。", exampleThai: "ฉันชอบเรียนภาษาจีน" },
];

const DAILY_SENTENCES = [
  { hanzi: "今天也要加油。", pinyin: "Jīntiān yě yào jiāyóu.", thai: "วันนี้ก็พยายามเข้านะ", note: "也 ใช้เพื่อบอกว่า “ด้วย / เช่นกัน”" },
  { hanzi: "慢慢来，不着急。", pinyin: "Mànmàn lái, bù zháojí.", thai: "ค่อย ๆ ทำ ไม่ต้องรีบ", note: "慢慢 แปลว่า ค่อย ๆ หรืออย่างช้า ๆ" },
  { hanzi: "我每天学一点中文。", pinyin: "Wǒ měitiān xué yìdiǎn Zhōngwén.", thai: "ฉันเรียนภาษาจีนวันละนิด", note: "每天 หมายถึง ทุกวัน และ 一点 หมายถึง เล็กน้อย" },
  { hanzi: "学习是一点一点积累的。", pinyin: "Xuéxí shì yìdiǎn yìdiǎn jīlěi de.", thai: "การเรียนรู้เกิดจากการสะสมทีละเล็กทีละน้อย", note: "一点一点 เน้นการทำสิ่งหนึ่งอย่างต่อเนื่องทีละนิด" },
  { hanzi: "今天学会了什么？", pinyin: "Jīntiān xuéhuì le shénme?", thai: "วันนี้เรียนรู้อะไรได้บ้าง?", note: "学会 หมายถึง เรียนรู้จนทำหรือเข้าใจได้" },
];

const STORAGE_KEY = "parseit:saved-words";
const DELETED_KEY = "parseit:deleted-words";
const STATS_KEY = "parseit:stats";
const ACTIVITY_KEY = "parseit:activity";
const PATTERNS_KEY = "parseit:patterns";
const REVIEW_INTERVALS = [1, 3, 7, 14, 30, 60];
const DAILY_GOAL_DEFAULTS = { sentences: 1, newWords: 5, reviews: 10, listening: 5 };

function wordKey(w) {
  return `${w.hanzi}__${w.pinyin}`;
}
function speakChinese(text) {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(String(text));
  utterance.lang = "zh-CN";
  utterance.rate = 0.82;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
  return true;
}

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + day;
}
function nowIso() {
  return new Date().toISOString();
}
function formatDateLocal(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + day;
}
function daysBetween(isoA, isoB) {
  const a = new Date(isoA + "T00:00:00");
  const b = new Date(isoB + "T00:00:00");
  return Math.round((b - a) / 86400000);
}
function isDue(w) {
  if (!w.lastReviewed) return true;
  const n = Math.min(w.reviewCount || 0, REVIEW_INTERVALS.length - 1);
  return daysBetween(w.lastReviewed, todayStr()) >= REVIEW_INTERVALS[n];
}
function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}
function saveJSON(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {}
}
function shuffleArray(n) {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function ToneMark({ tone }) {
  const color = TONE_COLORS[tone] || TONE_COLORS[5];
  const paths = { 1: "M3,4 L25,4", 2: "M3,11 L25,3", 3: "M3,6 Q14,15 25,3", 4: "M3,2 L25,12" };
  return (
    <svg width="28" height="16" viewBox="0 0 28 16" style={{ display: "block" }}>
      {tone === 5 ? (
        <circle cx="14" cy="8" r="2.2" fill={color} />
      ) : (
        <path d={paths[tone] || paths[1]} stroke={color} strokeWidth="2.2" strokeLinecap="round" fill="none" />
      )}
    </svg>
  );
}

function InkDivider() {
  return (
    <svg viewBox="0 0 400 14" style={{ width: "100%", height: "12px", display: "block" }} preserveAspectRatio="none">
      <path
        d="M2,7 C60,2 100,11 160,6 C220,1 260,10 340,5 C370,3 390,8 398,6"
        stroke={C.cardEdge}
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        opacity="0.8"
      />
    </svg>
  );
}

function pillStyle(active) {
  return {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    padding: "7px 13px",
    borderRadius: "999px",
    border: `1px solid ${active ? C.seal : C.cardEdge}`,
    background: active ? C.seal : C.card,
    color: active ? "#FFFFFF" : C.inkSoft,
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
    fontFamily: "'Noto Sans Thai', sans-serif",
  };
}

function tabStyle(active) {
  return {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    padding: "9px 14px",
    borderRadius: "12px",
    border: `1px solid ${active ? "#C9DFD7" : "transparent"}`,
    background: active ? "#E7F1ED" : "transparent",
    color: active ? C.seal : C.inkSoft,
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
    fontFamily: "'Noto Sans Thai', sans-serif",
    marginBottom: "0",
  };
}

export default function ParseIt() {
  const [activeTab, setActiveTab] = useState("home");

  const [input, setInput] = useState("");
  const [pinyinInput, setPinyinInput] = useState("");
  const [pinyinCandidates, setPinyinCandidates] = useState([]);
  const [pinyinLoading, setPinyinLoading] = useState(false);
  const [pinyinError, setPinyinError] = useState("");
  const [translation, setTranslation] = useState("");
  const [pattern, setPattern] = useState("");
  const [patternTag, setPatternTag] = useState("");
  const [hsk, setHsk] = useState("");
  const [words, setWords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [previewWord, setPreviewWord] = useState(null);
  const [revealed, setRevealed] = useState(false);

  const [savedWords, setSavedWords] = useState([]);
  const [deletedWords, setDeletedWords] = useState([]);
  const [savedLoaded, setSavedLoaded] = useState(false);
  const [showSaved, setShowSaved] = useState(false);

  const [breakdowns, setBreakdowns] = useState({});

  const [flashOpen, setFlashOpen] = useState(false);
  const [flashOrder, setFlashOrder] = useState([]);
  const [flashIdx, setFlashIdx] = useState(0);
  const [flashFlipped, setFlashFlipped] = useState(false);

  const [stats, setStats] = useState({ totalSentences: 0 });
  const [activity, setActivity] = useState([]);
  const [patternCounts, setPatternCounts] = useState({});
  const [dailyStats, setDailyStats] = useState({ date: todayStr(), sentences: 0, newWords: 0, reviews: 0 });
  const [dailyGoals, setDailyGoals] = useState(DAILY_GOAL_DEFAULTS);
  const [hskFilter, setHskFilter] = useState("all");
  const [wordSearch, setWordSearch] = useState("");
  const [expandedKey, setExpandedKey] = useState(null);
  const [hideMeaning, setHideMeaning] = useState(false);
  const [cloudStatus, setCloudStatus] = useState("loading");
  const [cloudHydrated, setCloudHydrated] = useState(false);

  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizSelected, setQuizSelected] = useState(null);
  const [quizScore, setQuizScore] = useState(0);




  useEffect(() => {
    const query = pinyinInput.trim();
    if (!query) {
      setPinyinCandidates([]);
      setPinyinLoading(false);
      setPinyinError("");
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setPinyinLoading(true);
      setPinyinError("");
      try {
        const response = await fetch(`/api/pinyin?text=${encodeURIComponent(query)}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "ค้นหาคำไม่สำเร็จ");
        setPinyinCandidates(Array.isArray(data.candidates) ? data.candidates : []);
        if (!data.candidates?.length) setPinyinError("ไม่พบคำแนะนำ ลองตรวจการสะกด Pinyin หรือแบ่งวรรคระหว่างคำ");
      } catch (err) {
        if (err.name !== "AbortError") {
          setPinyinCandidates([]);
          setPinyinError("เชื่อมต่อระบบแปลง Pinyin ไม่สำเร็จ ลองอีกครั้ง");
        }
      } finally {
        if (!controller.signal.aborted) setPinyinLoading(false);
      }
    }, 280);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [pinyinInput]);

  useEffect(() => {
    setSavedWords(loadJSON(STORAGE_KEY, []));
    setDeletedWords(loadJSON(DELETED_KEY, []));
    setStats(loadJSON(STATS_KEY, { totalSentences: 0 }));
    setActivity(loadJSON(ACTIVITY_KEY, []));
    setPatternCounts(loadJSON(PATTERNS_KEY, {}));
    setDailyStats(loadJSON("parseit:daily-stats", { date: todayStr(), sentences: 0, newWords: 0, reviews: 0, listening: 0 }));
    setDailyGoals(loadJSON("parseit:daily-goals", DAILY_GOAL_DEFAULTS));
    setSavedLoaded(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!cloudEnabled) {
        if (!cancelled) { setCloudStatus("local"); setCloudHydrated(true); }
        return;
      }
      try {
        const cloud = await loadCloudData();
        if (!cancelled && cloud) {
          const localWords = loadJSON(STORAGE_KEY, []);
          const localDeleted = loadJSON(DELETED_KEY, []);
          const cloudWords = Array.isArray(cloud.savedWords) ? cloud.savedWords : [];
          const cloudDeleted = Array.isArray(cloud.deletedWords) ? cloud.deletedWords : [];
          const wordMap = new Map();
          for (const raw of [...cloudWords, ...localWords]) {
            if (!raw?.hanzi) continue;
            const w = { ...raw, updatedAt: raw.updatedAt || (raw.savedAt ? raw.savedAt + "T00:00:00.000Z" : nowIso()) };
            const k = wordKey(w);
            const prev = wordMap.get(k);
            if (!prev || new Date(w.updatedAt).getTime() >= new Date(prev.updatedAt).getTime()) wordMap.set(k, w);
          }
          const tombMap = new Map();
          for (const raw of [...cloudDeleted, ...localDeleted]) {
            if (!raw?.key && !raw?.hanzi) continue;
            const key = raw.key || wordKey(raw);
            const deletedAt = raw.deletedAt || raw.updatedAt || nowIso();
            const prev = tombMap.get(key);
            if (!prev || new Date(deletedAt).getTime() >= new Date(prev.deletedAt).getTime()) tombMap.set(key, { key, deletedAt });
          }
          const mergedWords = Array.from(wordMap.values()).filter((w) => {
            const tomb = tombMap.get(wordKey(w));
            return !tomb || new Date(w.updatedAt).getTime() > new Date(tomb.deletedAt).getTime();
          });
          const mergedDeleted = Array.from(tombMap.values());
          const localStats = loadJSON(STATS_KEY, { totalSentences: 0 });
          const mergedStats = { totalSentences: Math.max(cloud.stats?.totalSentences || 0, localStats.totalSentences || 0) };
          const mergedActivity = Array.from(new Set([...(cloud.activity || []), ...loadJSON(ACTIVITY_KEY, [])]));
          const mergedPatterns = { ...(cloud.patternCounts || {}) };
          Object.entries(loadJSON(PATTERNS_KEY, {})).forEach(([k,v]) => { mergedPatterns[k] = Math.max(mergedPatterns[k] || 0, v); });
          setSavedWords(mergedWords); setDeletedWords(mergedDeleted); setStats(mergedStats); setActivity(mergedActivity); setPatternCounts(mergedPatterns);
          if (cloud.dailyStats) setDailyStats(cloud.dailyStats);
          if (cloud.dailyGoals) setDailyGoals(cloud.dailyGoals);
          saveJSON(STORAGE_KEY, mergedWords); saveJSON(DELETED_KEY, mergedDeleted); saveJSON(STATS_KEY, mergedStats); saveJSON(ACTIVITY_KEY, mergedActivity); saveJSON(PATTERNS_KEY, mergedPatterns);
        }
        if (!cancelled) {
          setCloudStatus("online");
          setCloudHydrated(true);
        }
      } catch (e) {
        if (!cancelled) setCloudStatus("error");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!cloudHydrated) return;
    saveJSON("parseit:daily-stats", dailyStats);
    saveJSON("parseit:daily-goals", dailyGoals);
    if (!cloudEnabled) return;
    const timer = setTimeout(async () => {
      try {
        await saveCloudData({ savedWords, deletedWords, stats, activity, patternCounts, dailyStats, dailyGoals });
        setCloudStatus("online");
      } catch (e) { setCloudStatus("error"); }
    }, 400);
    return () => clearTimeout(timer);
  }, [cloudHydrated, savedWords, deletedWords, stats, activity, patternCounts, dailyStats, dailyGoals]);

  function persistSaved(list) {
    setSavedWords(list);
    saveJSON(STORAGE_KEY, list);
  }
  function persistDeleted(list) {
    setDeletedWords(list);
    saveJSON(DELETED_KEY, list);
  }
  function bumpDaily(field) {
    const t = todayStr();
    setDailyStats((prev) => {
      const base = prev.date === t ? prev : { date: t, sentences: 0, newWords: 0, reviews: 0, listening: 0 };
      return { ...base, [field]: (base[field] || 0) + 1 };
    });
    setActivity((prev) => {
      if (prev.includes(t)) return prev;
      const next = [...prev, t];
      saveJSON(ACTIVITY_KEY, next);
      return next;
    });
  }
  function isSaved(w) {
    return savedWords.some((s) => wordKey(s) === wordKey(w));
  }
  function toggleSave(w) {
    const key = wordKey(w);
    if (isSaved(w)) {
      removeSaved(w);
      return;
    }
    const updatedAt = nowIso();
    persistSaved([...savedWords, { ...w, reviewCount: 0, lastReviewed: null, savedAt: todayStr(), updatedAt }]);
    persistDeleted(deletedWords.filter((d) => d.key !== key));
    bumpDaily("newWords");
  }
  function saveAllNewWords() {
    const freshWords = words.filter((w) => w?.hanzi && !isSaved(w));
    if (!freshWords.length) return;
    const stamp = nowIso();
    const additions = freshWords.map((w) => ({ ...w, reviewCount: 0, lastReviewed: null, savedAt: todayStr(), updatedAt: stamp }));
    persistSaved([...savedWords, ...additions]);
    freshWords.forEach(() => bumpDaily("newWords"));
  }
  function removeSaved(w) {
    const key = wordKey(w);
    persistSaved(savedWords.filter((s) => wordKey(s) !== key));
    persistDeleted([...deletedWords.filter((d) => d.key !== key), { key, deletedAt: nowIso() }]);
  }
  function markReviewed(w) {
    const next = savedWords.map((s) =>
      wordKey(s) === wordKey(w)
        ? { ...s, reviewCount: (s.reviewCount || 0) + 1, lastReviewed: todayStr(), updatedAt: nowIso() }
        : s
    );
    persistSaved(next);
    bumpDaily("reviews");
  }

  function startFlashcards(dueOnly) {
    const pool = dueOnly ? savedWords.filter(isDue) : savedWords;
    if (pool.length === 0) return;
    const order = shuffleArray(pool.length).map((i) => savedWords.indexOf(pool[i]));
    const queue = order.map((index) => ({ hanzi: savedWords[index].hanzi, pinyin: savedWords[index].pinyin || "" }));
    saveJSON("parseit:review-queue", queue);
    window.location.href = "/word?mode=review&index=0";
  }
  function shuffleFlash() {
    setFlashOrder(shuffleArray(savedWords.length));
    setFlashIdx(0);
    setFlashFlipped(false);
  }
  function nextCard() {
    setFlashFlipped(false);
    setFlashIdx((i) => (flashOrder.length ? (i + 1) % flashOrder.length : 0));
  }
  function prevCard() {
    setFlashFlipped(false);
    setFlashIdx((i) => (flashOrder.length ? (i - 1 + flashOrder.length) % flashOrder.length : 0));
  }
  function closeFlash() {
    setFlashOpen(false);
  }
  function flipFlash() {
    setFlashFlipped((f) => !f);
  }
  function rateFlashRemembered() {
    if (!flashWord) return;
    markReviewed(flashWord);
    nextCard();
  }
  function rateFlashForgotten() {
    if (!flashWord) return;
    const next = savedWords.map((s) =>
      wordKey(s) === wordKey(flashWord)
        ? { ...s, reviewCount: 0, lastReviewed: todayStr(), updatedAt: nowIso() }
        : s
    );
    persistSaved(next);
    nextCard();
  }
  const flashWord = flashOpen && flashOrder.length > 0 ? savedWords[flashOrder[flashIdx]] : null;

  async function segment(sentence) {
    const text = sentence.trim();
    if (!text) return;
    setLoading(true);
    setError("");
    setWords([]);
    setTranslation("");
    setPattern("");
    setPatternTag("");
    setHsk("");
    setPreviewWord(null);
    setRevealed(false);

    const cacheKey = "parseit-cache:segment:" + text;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        setTranslation(parsed.translation || "");
        setPattern(parsed.pattern || "");
        setPatternTag(parsed.patternTag || "");
        setHsk(parsed.hsk || "");
        setWords(Array.isArray(parsed.words) ? parsed.words : []);
        const cachedPatternLogRaw = loadJSON(PATTERN_LOG_KEY, {});
        const cachedPatternLog = cachedPatternLogRaw && typeof cachedPatternLogRaw === "object" && !Array.isArray(cachedPatternLogRaw) ? cachedPatternLogRaw : {};
        const cachedLogTag = PATTERN_TAGS.includes(parsed.patternTag) ? parsed.patternTag : "อื่นๆ";
        const cachedEntries = Array.isArray(cachedPatternLog[cachedLogTag]) ? cachedPatternLog[cachedLogTag] : [];
        if (!cachedEntries.some((entry) => entry.hanzi === text)) {
          cachedEntries.push({
            hanzi: text,
            pinyin: (parsed.words || []).map((w) => w.pinyin).join(" "),
            thai: parsed.translation || "",
            pattern: parsed.pattern || "",
            at: todayStr(),
          });
          cachedPatternLog[cachedLogTag] = cachedEntries.slice(-30);
          saveJSON(PATTERN_LOG_KEY, cachedPatternLog);
        }
        setTimeout(() => setRevealed(true), 30);
        setLoading(false);
        return;
      }
    } catch (e) {}

    try {
      const res = await fetch("/api/segment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const parsed = await res.json();
      if (parsed.error) throw new Error(parsed.error);
      setTranslation(parsed.translation || "");
      setPattern(parsed.pattern || "");
      setPatternTag(parsed.patternTag || "");
      setHsk(parsed.hsk || "");
      setWords(Array.isArray(parsed.words) ? parsed.words : []);
      setTimeout(() => setRevealed(true), 30);
      try {
        localStorage.setItem(cacheKey, JSON.stringify(parsed));
      } catch (e) {}

      const nextStats = { totalSentences: (stats.totalSentences || 0) + 1 };
      bumpDaily("sentences");
      setStats(nextStats);
      saveJSON(STATS_KEY, nextStats);

      const today = todayStr();
      if (!activity.includes(today)) {
        const nextActivity = [...activity, today];
        setActivity(nextActivity);
        saveJSON(ACTIVITY_KEY, nextActivity);
      }

      const tag = PATTERN_TAGS.includes(parsed.patternTag) ? parsed.patternTag : "อื่นๆ";
      const nextCounts = { ...patternCounts, [tag]: (patternCounts[tag] || 0) + 1 };
      setPatternCounts(nextCounts);
      saveJSON(PATTERNS_KEY, nextCounts);

      const patternLogRaw = loadJSON(PATTERN_LOG_KEY, {});
      const patternLog = patternLogRaw && typeof patternLogRaw === "object" && !Array.isArray(patternLogRaw) ? patternLogRaw : {};
      const logTag = PATTERN_TAGS.includes(parsed.patternTag) ? parsed.patternTag : "อื่นๆ";
      const entries = Array.isArray(patternLog[logTag]) ? patternLog[logTag] : [];
      if (!entries.some((e) => e.hanzi === text)) {
        entries.push({
          hanzi: text,
          pinyin: (parsed.words || []).map((w) => w.pinyin).join(" "),
          thai: parsed.translation || "",
          pattern: parsed.pattern || "",
          at: todayStr(),
        });
      }
      patternLog[logTag] = entries.slice(-30);
      saveJSON(PATTERN_LOG_KEY, patternLog);
    } catch (e) {
      setError("แยกคำไม่สำเร็จ: " + (e?.message || "เกิดข้อผิดพลาดไม่ทราบสาเหตุ"));
    } finally {
      setLoading(false);
    }
  }

  async function loadBreakdown(w) {
    const key = wordKey(w);
    if (breakdowns[key]) return;
    const cacheKey = "parseit-cache:breakdown-v2:" + key;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        setBreakdowns((prev) => ({ ...prev, [key]: { status: "done", chars: JSON.parse(cached) } }));
        return;
      }
    } catch (e) {}
    setBreakdowns((prev) => ({ ...prev, [key]: { status: "loading", chars: [] } }));
    try {
      const res = await fetch("/api/breakdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hanzi: w.hanzi, pinyin: w.pinyin }),
      });
      const parsed = await res.json();
      if (parsed.error) throw new Error(parsed.error);
      const chars = Array.isArray(parsed.chars) ? parsed.chars : [];
      setBreakdowns((prev) => ({ ...prev, [key]: { status: "done", chars } }));
      try {
        localStorage.setItem(cacheKey, JSON.stringify(chars));
      } catch (e) {}
    } catch (e) {
      setBreakdowns((prev) => ({ ...prev, [key]: { status: "error", chars: [] } }));
    }
  }
  function openPreview(w) {
    if (!w?.hanzi) return;
    setPreviewWord(w);
    loadBreakdown(w);
  }

  // ---- quiz ----
  function generateQuiz(mode = "all") {
    if (savedWords.length < 4) return;
    const duePool = savedWords.filter(isDue);
    const basePool = mode === "due" && duePool.length >= 4
      ? duePool
      : mode === "due"
        ? [...duePool, ...shuffleArray(savedWords.length).map((i) => savedWords[i]).filter((w) => !duePool.some((d) => wordKey(d) === wordKey(w)))]
        : savedWords;
    const pool = shuffleArray(basePool.length)
      .slice(0, Math.min(8, basePool.length))
      .map((i) => basePool[i]);
    const order = shuffleArray(pool.length);
    const questions = order.map((idx) => {
      const correct = pool[idx];
      const others = pool.filter((_, i) => i !== idx);
      const distractorIdx = shuffleArray(others.length).slice(0, 3);
      const distractors = distractorIdx.map((i) => others[i]);
      const optionPool = shuffleArray(4);
      const options = new Array(4);
      let correctPos = -1;
      [correct, ...distractors].forEach((w, orig) => {
        const pos = optionPool[orig];
        options[pos] = w;
        if (orig === 0) correctPos = pos;
      });
      const promptType = Math.random() < 0.5 ? "hanzi" : "meaning";
      return { word: correct, options, correctIndex: correctPos, promptType };
    });
    setQuizQuestions(questions);
    setQuizIdx(0);
    setQuizSelected(null);
    setQuizScore(0);
  }
  function answerQuiz(i) {
    if (quizSelected !== null) return;
    setQuizSelected(i);
    if (i === quizQuestions[quizIdx].correctIndex) {
      setQuizScore((s) => s + 1);
      markReviewed(quizQuestions[quizIdx].word);
    }
  }
  function nextQuiz() {
    setQuizSelected(null);
    setQuizIdx((i) => i + 1);
  }

  function toggleExpand(w) {
    const k = wordKey(w);
    setExpandedKey((cur) => (cur === k ? null : k));
  }

  function nextDueText(w) {
    if (!w.lastReviewed) return "ครบกำหนดแล้ว";
    const n = Math.min(w.reviewCount || 0, REVIEW_INTERVALS.length - 1);
    const left = REVIEW_INTERVALS[n] - daysBetween(w.lastReviewed, todayStr());
    return left <= 0 ? "ครบกำหนดแล้ว" : `อีก ${left} วัน`;
  }
  const rolesInSentence = Array.from(new Set(words.map((w) => w.role))).filter((r) => ROLE_COLORS[r]);
  const activeBreakdown = previewWord ? breakdowns[wordKey(previewWord)] : null;

  const dueWords = savedWords.filter(isDue);
  const todayDate = todayStr();
  const dailySentence = DAILY_SENTENCES[Math.floor(new Date(todayDate + "T00:00:00").getTime() / 86400000) % DAILY_SENTENCES.length];
  const dayNumber = Math.floor(new Date(todayDate + "T00:00:00").getTime() / 86400000);
  const dailyDiscovery = DAILY_DISCOVERIES[((dayNumber % DAILY_DISCOVERIES.length) + DAILY_DISCOVERIES.length) % DAILY_DISCOVERIES.length];
  const personalVocabulary = [...savedWords]
    .sort((a, b) => String(b.savedAt || "").localeCompare(String(a.savedAt || "")))
    .slice(0, 4);
  const journeyMilestones = [
    { target: 1, label: "คำแรก", detail: "บันทึกคำศัพท์คำแรกของคุณ" },
    { target: 10, label: "10 คำ", detail: "สะสมคำศัพท์ให้ครบ 10 คำ" },
    { target: 30, label: "30 คำ", detail: "สร้างคลังคำศัพท์ 30 คำ" },
    { target: 50, label: "50 คำ", detail: "ก้าวสู่คลังคำศัพท์ 50 คำ" },
    { target: 100, label: "100 คำ", detail: "สะสมคำศัพท์ครบ 100 คำ" },
  ];
  const nextMilestone = journeyMilestones.find((item) => savedWords.length < item.target) || { target: 100, label: "100 คำ", detail: "คุณผ่านหมุดหมาย 100 คำแล้ว!" };
  const previousMilestone = [...journeyMilestones].reverse().find((item) => savedWords.length >= item.target);
  const milestoneStart = previousMilestone?.target || 0;
  const milestoneProgress = savedWords.length >= 100 ? 100 : Math.min(100, Math.round(((savedWords.length - milestoneStart) / Math.max(1, nextMilestone.target - milestoneStart)) * 100));
  const hourNow = new Date().getHours();
  const greeting = hourNow < 11 ? "อรุณสวัสดิ์" : hourNow < 17 ? "สวัสดีตอนบ่าย" : "สวัสดีตอนเย็น";
  const weeklyActivity = activity.filter((date) => daysBetween(date, todayDate) >= 0 && daysBetween(date, todayDate) < 7).length;
  const currentStreak = (() => {
    let count = 0;
    let offset = activity.includes(todayDate) ? 0 : 1;
    while (offset < 365) {
      const date = formatDateLocal(new Date(new Date(todayDate + "T00:00:00").getTime() - offset * 86400000));
      if (!activity.includes(date)) break;
      count += 1;
      offset += 1;
    }
    return count;
  })();
  const dailyTasks = [
    { label: "แยกประโยค", done: dailyStats.date === todayDate ? (dailyStats.sentences || 0) : 0, goal: 1, action: () => setActiveTab("parse"), detail: "ลองแยกประโยคจีน 1 ประโยค" },
    { label: "เก็บคำศัพท์", done: dailyStats.date === todayDate ? (dailyStats.newWords || 0) : 0, goal: 5, action: () => setShowSaved(true), detail: "บันทึกคำศัพท์ใหม่ 5 คำ" },
    { label: "ทบทวนคำ", done: dailyStats.date === todayDate ? (dailyStats.reviews || 0) : 0, goal: 10, action: () => startFlashcards(true), detail: "ทบทวนคำศัพท์ 10 คำ" },
  ];
  const completedTasks = dailyTasks.filter((task) => task.done >= task.goal).length;
  const dailyCompletion = Math.round((completedTasks / dailyTasks.length) * 100);

  const yesterdayDate = formatDateLocal(new Date(new Date(todayDate).getTime() - 86400000));
  const returnedToday = activity.includes(yesterdayDate) && !activity.includes(todayDate);
  const todayMessage = completedTasks === 3
    ? "วันนี้คุณทำครบทุกเป้าหมายแล้ว เก่งมาก! พักได้อย่างภูมิใจเลย"
    : completedTasks > 0
      ? "คุณเริ่มต้นไปแล้ว \u2014 อีกนิดเดียวก็ครบเป้าหมายของวันนี้"
      : returnedToday
        ? "ดีใจที่กลับมาเรียนด้วยกันอีกครั้ง มาเริ่มจากเรื่องเล็ก ๆ กันนะ"
        : "ทุกครั้งที่กลับมาเรียน คืออีกก้าวเล็ก ๆ ของคุณ";
  const weekStrip = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(new Date(todayDate + "T00:00:00").getTime() - (6 - index) * 86400000);
    const key = formatDateLocal(date);
    return {
      key,
      label: ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."][date.getDay()],
      active: activity.includes(key),
      today: key === todayDate,
    };
  });
  const filteredSavedWords = savedWords.filter((w) => {
    const q = wordSearch.trim().toLowerCase();
    const textOk = !q || [w.hanzi, w.pinyin, w.thai].some((v) => String(v || "").toLowerCase().includes(q));
    const hskOk = hskFilter === "all" || String(w.hsk || "unknown") === hskFilter;
    return textOk && hskOk;
  });
  // last 84 days heatmap
  const heatDays = [];
  {
    const d = new Date();
    for (let i = 83; i >= 0; i--) {
      const dd = new Date(d);
      dd.setDate(d.getDate() - i);
      heatDays.push(formatDateLocal(dd));
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "radial-gradient(circle at 85% 0%, rgba(67,138,115,0.09), transparent 32%), linear-gradient(180deg, #F8FAF8 0%, #F4F7F5 100%)", fontFamily: "'Noto Sans Thai', 'Inter', sans-serif", color: C.ink }}>
      <style>{`
        body { background: #F8FAF8; color: ${C.ink}; }
        .cj-textarea::placeholder { color: ${C.faint}; }
        .cj-word:hover { transform: translateY(-2px); }
        .cj-word { transition: transform 0.15s ease, box-shadow 0.15s ease; }
        .cj-star:hover { transform: scale(1.15); }
        .cj-canvas { touch-action: none; cursor: crosshair; border-radius: 4px; }
        .cj-opt:hover { filter: brightness(1.03); }
        * { box-sizing: border-box; }
        button, textarea { -webkit-tap-highlight-color: transparent; }
        button { touch-action: manipulation; }
        .juzi-shell { width: 100%; }
        .juzi-shell { letter-spacing: -.01em; }
        .juzi-header h1 { color: ${C.ink} !important; }
        .juzi-header { padding-bottom: 22px; border-bottom: 1px solid rgba(23,107,104,.14); }
        .juzi-shell input:focus, .juzi-shell select:focus, .cj-textarea:focus { outline: none; border-color: #176B68 !important; box-shadow: 0 0 0 4px rgba(23,107,104,.10) !important; }
        .juzi-shell button { transition: transform .16s ease, box-shadow .16s ease, background .16s ease; }
        .juzi-shell button:hover { transform: translateY(-1px); }
        .juzi-shell button:focus-visible { outline: 3px solid rgba(23,107,104,.24); outline-offset: 2px; }
        .juzi-home section { border-radius: 18px !important; box-shadow: 0 8px 28px rgba(31,65,57,.055) !important; }
        .juzi-scenario-card { border-color: #DCE7E2; border-radius: 14px; background: #FFFFFF; }
        .juzi-home section { animation: juzi-rise .38s ease both; }
        .juzi-home section:nth-child(2) { animation-delay: .04s; }
        .juzi-home section:nth-child(3) { animation-delay: .08s; }
        @keyframes juzi-rise { from { opacity: 0; transform: translateY(7px); } to { opacity: 1; transform: translateY(0); } }
        .juzi-scenario-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .juzi-scenario-card { min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 7px; text-align: left; padding: 16px; border: 1px solid #DCE7E2; border-radius: 14px; background: #FFFFFF; cursor: pointer; transition: transform .15s ease, box-shadow .15s ease; }
        .juzi-scenario-card:hover { transform: translateY(-2px); box-shadow: 0 5px 16px rgba(31,65,57,.08); }
        @media (max-width: 420px) { .juzi-scenario-grid { grid-template-columns: 1fr; } }
        .juzi-header { padding-bottom: 22px; border-bottom: 1px solid rgba(23,107,104,0.16); }
        .cj-textarea { transition: border-color .18s ease, box-shadow .18s ease; }
        .cj-textarea:focus { border-color: ${C.seal} !important; box-shadow: 0 0 0 3px rgba(23,107,104,.12); }
        @media (max-width: 640px) {
          .juzi-shell { padding-top: 14px !important; padding-bottom: 36px !important; }
          .juzi-header { align-items: flex-start !important; gap: 10px !important; }
          .juzi-header h1 { font-size: 24px !important; }
          .juzi-header > div:last-child { width: 100%; justify-content: flex-start !important; }
          .cj-textarea { font-size: 20px !important; min-height: 120px !important; }
          .cj-word { min-width: 0 !important; }
          .juzi-shell button { min-height: 40px; }
        }
        @media (min-width: 641px) and (max-width: 1024px) {
          .juzi-shell { max-width: 900px !important; padding-left: 24px !important; padding-right: 24px !important; }
        }

        /* Juzi UX refresh: persistent navigation, clearer learning workspace */
        @media (min-width: 1025px) {
          .juzi-shell { max-width: 1480px !important; padding-left: 230px !important; }
          .juzi-tabs {
            position: fixed; z-index: 40; left: 24px; top: 50%; transform: translateY(-50%);
            width: 184px; display: flex; flex-direction: column; gap: 7px !important;
            padding: 12px; margin: 0 !important; border: 1px solid #E1E9E5 !important;
            border-radius: 20px; background: rgba(255,255,255,.94);
            box-shadow: 0 16px 44px rgba(32,44,43,.10); backdrop-filter: blur(16px);
          }
          .juzi-tabs button { width: 100%; justify-content: flex-start; min-height: 48px; padding: 11px 13px !important; border-radius: 12px !important; font-size: 13px !important; }
          .juzi-tabs button[aria-current="page"] { background: #E7F1ED !important; border-color: #C9DFD7 !important; color: #176B68 !important; }
          .juzi-tabs + .juzi-home, .juzi-tabs + .juzi-parse-view, .juzi-tabs + .juzi-dashboard-view,
          .juzi-tabs + .juzi-grammar-view, .juzi-tabs + .juzi-quiz-view { margin-left: 0 !important; }
        }
        .juzi-home {
          display: grid !important; grid-template-columns: minmax(0, 1.08fr) minmax(0, .92fr);
          align-items: start; gap: 18px !important;
        }
        .juzi-home > section:nth-child(1), .juzi-home > section:nth-child(6), .juzi-home > section:nth-child(9) { grid-column: 1 / -1; }
        .juzi-home > section { min-width: 0; height: 100%; }
        .juzi-home > section:nth-child(2) { grid-column: 1; }
        .juzi-home > section:nth-child(3) { grid-column: 2; }
        .juzi-home > section:nth-child(4) { grid-column: 1; }
        .juzi-home > section:nth-child(5) { grid-column: 2; }
        .juzi-home > section:nth-child(7) { grid-column: 1; }
        .juzi-home > section:nth-child(8) { grid-column: 2; }
        .juzi-parse-view { max-width: 1120px; margin-left: auto; margin-right: auto; }
        .juzi-parse-input { border-radius: 22px !important; padding: clamp(18px, 3vw, 30px) !important; box-shadow: 0 14px 42px rgba(32,44,43,.07) !important; }
        .juzi-parse-input textarea { min-height: 150px !important; background: #FBFCFA !important; font-size: clamp(22px, 3vw, 28px) !important; }
        .juzi-dashboard-view > div, .juzi-quiz-view > div { border-radius: 18px !important; }
        .juzi-shell input, .juzi-shell select, .juzi-shell textarea { border-radius: 11px !important; }
        .juzi-shell button { font-family: inherit; }
        .juzi-shell button:disabled { transform: none !important; opacity: .55; cursor: not-allowed !important; }
        @media (max-width: 1024px) {
          .juzi-shell { max-width: 920px !important; padding-left: 20px !important; padding-right: 20px !important; }
          .juzi-tabs {
            position: sticky; z-index: 40; top: 8px; transform: none; width: 100%;
            display: flex; flex-wrap: nowrap !important; overflow-x: auto; gap: 5px !important;
            padding: 7px; margin: 18px 0 0 !important; border: 1px solid #E1E9E5 !important;
            border-radius: 16px; background: rgba(255,255,255,.94);
            box-shadow: 0 8px 24px rgba(32,44,43,.08); backdrop-filter: blur(14px);
            scrollbar-width: none;
          }
          .juzi-tabs::-webkit-scrollbar { display: none; }
          .juzi-tabs button { flex: 1 0 auto; justify-content: center; white-space: nowrap; padding: 10px 12px !important; border-radius: 11px !important; }
          .juzi-tabs button[aria-current="page"] { background: #E7F1ED !important; border-color: #C9DFD7 !important; color: #176B68 !important; }
          .juzi-tabs + .juzi-home, .juzi-tabs + .juzi-parse-view, .juzi-tabs + .juzi-dashboard-view,
          .juzi-tabs + .juzi-grammar-view, .juzi-tabs + .juzi-quiz-view { margin-left: 0 !important; }
        }
        @media (max-width: 640px) {
          .juzi-shell { padding: 12px 12px 104px !important; }
          .juzi-header { padding-bottom: 14px !important; }
          .juzi-header > div:first-child { gap: 10px !important; }
          .juzi-header img { width: 44px !important; height: 44px !important; }
          .juzi-header h1 { font-size: 23px !important; }
          .juzi-header p { font-size: 11px !important; }
          .juzi-tabs {
            position: fixed; top: auto; bottom: max(10px, env(safe-area-inset-bottom)); left: 10px; right: 10px;
            width: auto; margin: 0 !important; padding: 7px 5px; gap: 2px !important;
            border-radius: 18px; background: rgba(255,255,255,.97);
            box-shadow: 0 10px 34px rgba(25,48,43,.18); border: 1px solid #DDE8E2 !important;
          }
          .juzi-tabs button { flex: 1 1 20%; min-width: 0; min-height: 50px !important; padding: 5px 2px !important; display: flex; flex-direction: column; gap: 3px !important; font-size: 9.5px !important; line-height: 1.2; }
          .juzi-tabs button svg { width: 17px; height: 17px; }
          .juzi-home { grid-template-columns: minmax(0, 1fr) !important; gap: 12px !important; }
          .juzi-home > section { grid-column: 1 !important; }
          .juzi-home > section:nth-child(1) { padding: 19px !important; }
          .juzi-home > section:nth-child(6) { grid-column: 1 !important; }
          .juzi-scenario-grid { grid-template-columns: 1fr !important; }
          .juzi-parse-view { margin-top: 14px !important; }
          .juzi-parse-input { padding: 16px !important; }
          .juzi-parse-input textarea { min-height: 126px !important; }
          .juzi-quiz-view button { min-width: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .juzi-shell *, .juzi-shell *::before, .juzi-shell *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
        }

        /* Juzi playful learning identity */
        .juzi-shell { animation: juzi-page-in .55s cubic-bezier(.2,.7,.2,1) both; }
        @keyframes juzi-page-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .juzi-home > section { position: relative; overflow: hidden; border-radius: 24px !important; border: 1px solid rgba(207,224,218,.9) !important; box-shadow: 0 12px 34px rgba(35,73,67,.07) !important; transition: transform .24s ease, box-shadow .24s ease, border-color .24s ease; }
        .juzi-home > section:not(:first-child):hover { transform: translateY(-4px); box-shadow: 0 18px 42px rgba(35,73,67,.12) !important; border-color: rgba(95,165,145,.55) !important; }
        .juzi-home > section:nth-child(2)::before, .juzi-home > section:nth-child(3)::before, .juzi-home > section:nth-child(4)::before, .juzi-home > section:nth-child(5)::before { content:""; position:absolute; left:20px; right:20px; top:0; height:3px; border-radius:0 0 8px 8px; background:linear-gradient(90deg,#62B6A1,#A4C96D,#FF9B7A,#9A8CE0); opacity:.9; }
        .juzi-home > section:first-child { min-height: 270px; border: 0 !important; border-radius: 30px !important; background: radial-gradient(circle at 82% 28%,rgba(255,255,255,.17),transparent 22%), radial-gradient(circle at 70% 100%,rgba(255,174,133,.2),transparent 28%), linear-gradient(118deg,#153C3B 0%,#176B67 54%,#4A9B83 100%) !important; box-shadow: 0 22px 54px rgba(21,83,74,.22) !important; color:#fff !important; }
        .juzi-home > section:first-child h2 { color:#FFFDF6 !important; font-size:clamp(25px,4vw,36px) !important; letter-spacing:-.035em; }
        .juzi-home > section:first-child p { color:rgba(248,255,250,.78) !important; }
        .juzi-home > section:first-child .juzi-hero-copy { position:relative; z-index:2; max-width:66%; }
        .juzi-hero-art { position:absolute; right:5%; top:50%; transform:translateY(-50%); width:250px; height:230px; display:grid; place-items:center; pointer-events:none; }
        .juzi-hero-orbit { position:absolute; width:205px; height:205px; border:1px solid rgba(255,255,255,.26); border-radius:50%; animation:juzi-orbit 24s linear infinite; }
        .juzi-hero-orbit::before,.juzi-hero-orbit::after { content:""; position:absolute; width:13px; height:13px; border-radius:50%; background:#FFC58C; box-shadow:0 0 0 7px rgba(255,197,140,.13); }
        .juzi-hero-orbit::before { top:20px; left:26px; }
        .juzi-hero-orbit::after { right:12px; bottom:36px; width:8px; height:8px; background:#A8D9C1; }
        .juzi-hero-character { position:relative; display:grid; place-items:center; width:142px; height:142px; border-radius:38px; transform:rotate(-7deg); background:linear-gradient(145deg,#FFF9E9,#F7DDB9); color:#1A5B55; font:800 76px/1 'Noto Serif SC',serif; box-shadow:0 18px 38px rgba(7,40,37,.25),inset 0 0 0 7px rgba(255,255,255,.48); animation:juzi-float 4.8s ease-in-out infinite; }
        .juzi-hero-sticker { position:absolute; right:5px; bottom:25px; padding:8px 12px; border-radius:14px; background:#FF987E; color:#fff; font-size:11px; font-weight:800; transform:rotate(7deg); box-shadow:0 8px 20px rgba(15,55,49,.2); }
        @keyframes juzi-float { 0%,100%{transform:translateY(0) rotate(-7deg)} 50%{transform:translateY(-10px) rotate(-3deg)} }
        @keyframes juzi-orbit { to { transform:rotate(360deg); } }
        .juzi-tabs { border-color:rgba(193,218,209,.9) !important; background:rgba(255,255,255,.88) !important; box-shadow:0 14px 38px rgba(28,65,59,.12) !important; }
        .juzi-tabs button { transition:background .2s ease,color .2s ease,transform .2s ease,box-shadow .2s ease !important; }
        .juzi-tabs button:hover { background:#F0F7F3 !important; transform:translateX(3px) !important; }
        .juzi-tabs button[aria-current="page"] { background:linear-gradient(135deg,#DDF2E9,#E8E9FF) !important; color:#176B67 !important; box-shadow:inset 3px 0 0 #48A58E,0 5px 14px rgba(43,113,96,.08); }
        .juzi-word-studio { animation:juzi-studio-in .42s cubic-bezier(.2,.8,.2,1) both; border-radius:30px !important; }
        @keyframes juzi-studio-in { from { opacity:0; transform:translateY(14px) scale(.99); } to { opacity:1; transform:translateY(0) scale(1); } }
        .juzi-word-hero { min-height:270px; background:radial-gradient(circle at 84% 22%,rgba(255,198,144,.24),transparent 22%),radial-gradient(circle at 70% 100%,rgba(148,213,184,.22),transparent 30%),linear-gradient(125deg,#142F35 0%,#176B67 56%,#438E79 100%) !important; }
        .juzi-word-glyph { display:inline-flex; align-items:center; justify-content:center; min-width:120px; min-height:132px; padding:10px 18px; border-radius:32px; background:linear-gradient(145deg,#FFF9EB,#F6DDB9); color:#185B55; box-shadow:0 18px 38px rgba(0,0,0,.2),inset 0 0 0 6px rgba(255,255,255,.42); transform:rotate(-4deg); animation:juzi-float 5s ease-in-out infinite; }
        .juzi-word-step { background:rgba(255,255,255,.12); border:1px solid rgba(255,255,255,.2); border-radius:13px; padding:8px 12px; font-size:11px; transition:background .2s ease,transform .2s ease; }
        .juzi-word-step:hover { background:rgba(255,255,255,.22); transform:translateY(-2px); }
        .juzi-word-studio button { transition:transform .18s ease,box-shadow .18s ease,background .18s ease !important; }
        .juzi-word-studio button:hover { transform:translateY(-2px); box-shadow:0 8px 20px rgba(23,75,66,.12); }
        .juzi-word-studio [data-learning-panel] { border-radius:20px !important; }
        .juzi-home button { transition:transform .18s ease,box-shadow .18s ease,filter .18s ease !important; }
        .juzi-home button:hover { filter:saturate(1.08); }
        .juzi-home button:active,.juzi-word-studio button:active { transform:scale(.98) !important; }
        @media (max-width: 760px) {
          .juzi-home > section:first-child { min-height:250px; }
          .juzi-home > section:first-child .juzi-hero-copy { max-width:100%; padding-right:0; }
          .juzi-hero-art { width:116px; height:120px; right:10px; top:auto; bottom:4px; transform:none; opacity:.28; }
          .juzi-hero-orbit { width:108px; height:108px; }
          .juzi-hero-character { width:78px; height:78px; min-height:78px; min-width:78px; border-radius:24px; font-size:43px; }
          .juzi-hero-sticker { display:none; }
          .juzi-home > section:first-child h2 { max-width:88%; }
          .juzi-word-glyph { min-width:82px; min-height:90px; font-size:62px !important; border-radius:24px; }
          .juzi-word-hero { min-height:230px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .juzi-hero-orbit,.juzi-hero-character,.juzi-shell,.juzi-word-studio { animation:none !important; }
        }

        /* Progress dashboard: visual journey, weekly rhythm and learning milestones */
        .juzi-progress-view { max-width: 1120px; margin: 0 auto; animation: juzi-rise .4s ease both; }
        .juzi-progress-hero { position:relative; overflow:hidden; display:flex; align-items:center; justify-content:space-between; gap:24px; min-height:285px; padding:clamp(24px,4vw,42px); border-radius:30px; color:#fff; background:radial-gradient(circle at 78% 18%,rgba(255,190,139,.22),transparent 24%),radial-gradient(circle at 66% 100%,rgba(133,212,179,.2),transparent 30%),linear-gradient(120deg,#203A52 0%,#315F70 48%,#438E83 100%); box-shadow:0 22px 54px rgba(35,73,91,.18); }
        .juzi-progress-hero-copy { position:relative; z-index:2; width:min(100%,650px); }
        .juzi-progress-eyebrow,.juzi-progress-kicker { font-size:10px; font-weight:850; letter-spacing:.15em; color:#80CBB5; }
        .juzi-progress-hero h2 { margin:10px 0 5px; max-width:570px; font-size:clamp(24px,4vw,35px); line-height:1.35; letter-spacing:-.035em; color:#FFFDF7; }
        .juzi-progress-hero p { margin:0; color:rgba(245,252,249,.76); font-size:13px; line-height:1.7; }
        .juzi-progress-total { display:flex; align-items:baseline; gap:11px; margin-top:20px; }
        .juzi-progress-total strong { font-size:clamp(48px,7vw,66px); line-height:1; letter-spacing:-.06em; color:#FFE2B8; }
        .juzi-progress-total span { font-size:13px; color:#F1F7F3; }
        .juzi-progress-milestone { max-width:500px; margin-top:17px; }
        .juzi-progress-milestone-label { display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap; font-size:11px; color:rgba(255,255,255,.85); }
        .juzi-progress-milestone-label strong { color:#FFE2B8; }
        .juzi-progress-track { height:9px; margin-top:8px; overflow:hidden; border-radius:20px; background:rgba(255,255,255,.2); }
        .juzi-progress-track span { display:block; height:100%; border-radius:20px; background:linear-gradient(90deg,#F6B77C,#FFE5A9); box-shadow:0 0 18px rgba(255,216,158,.45); transition:width .5s ease; }
        .juzi-progress-milestone small { display:block; margin-top:6px; color:rgba(255,255,255,.68); font-size:10px; }
        .juzi-progress-orbit { position:relative; flex:0 0 220px; height:220px; display:grid; place-items:center; margin-right:2%; }
        .juzi-progress-orbit-ring { position:absolute; width:205px; height:205px; border:1px solid rgba(255,255,255,.28); border-radius:50%; box-shadow:0 0 0 17px rgba(255,255,255,.035),0 0 0 36px rgba(255,255,255,.025); animation:juzi-orbit 28s linear infinite; }
        .juzi-progress-orbit-ring::before,.juzi-progress-orbit-ring::after { content:""; position:absolute; width:13px; height:13px; border-radius:50%; background:#FFC58C; box-shadow:0 0 0 7px rgba(255,197,140,.13); }
        .juzi-progress-orbit-ring::before { top:18px; left:34px; }.juzi-progress-orbit-ring::after { right:8px; bottom:46px; background:#9EDBC4; }
        .juzi-progress-orbit-core { display:grid; place-items:center; width:132px; height:132px; border-radius:38px; transform:rotate(-7deg); background:linear-gradient(145deg,#FFF8E8,#F4D9B6); color:#315F65; font:800 76px/1 'Noto Serif SC',serif; box-shadow:0 18px 38px rgba(7,40,37,.25),inset 0 0 0 7px rgba(255,255,255,.48); animation:juzi-float 5s ease-in-out infinite; }
        .juzi-progress-orbit-dot { position:absolute; display:grid; place-items:center; width:35px; height:35px; border-radius:12px; background:#F39A7A; color:white; font-weight:800; box-shadow:0 7px 18px rgba(0,0,0,.18); }.juzi-progress-orbit-dot.dot-one { top:12px; right:25px; transform:rotate(10deg); }.juzi-progress-orbit-dot.dot-two { bottom:15px; left:14px; background:#9AC8AE; color:#204F4D; transform:rotate(-9deg); }
        .juzi-progress-metrics { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; }
        .juzi-progress-metric { position:relative; overflow:hidden; min-width:0; display:flex; flex-direction:column; align-items:flex-start; padding:18px; border:1px solid #E2EAE6; border-radius:21px; background:#fff; box-shadow:0 8px 24px rgba(31,65,57,.045); transition:transform .2s ease,box-shadow .2s ease; }
        .juzi-progress-metric:hover { transform:translateY(-3px); box-shadow:0 14px 30px rgba(31,65,57,.09); }
        .juzi-progress-metric::after { content:""; position:absolute; width:90px; height:90px; right:-35px; bottom:-42px; border-radius:50%; background:currentColor; opacity:.07; }
        .juzi-progress-metric-icon { display:grid; place-items:center; width:38px; height:38px; border-radius:13px; margin-bottom:12px; }
        .juzi-progress-metric strong { font-size:32px; line-height:1; letter-spacing:-.04em; color:#243C45; }
        .juzi-progress-metric>span:not(.juzi-progress-metric-icon) { margin-top:6px; color:#354E54; font-size:12px; font-weight:800; }
        .juzi-progress-metric small { margin-top:4px; color:#89999A; font-size:10px; }
        .metric-violet { color:#8D7BD0; }.metric-violet .juzi-progress-metric-icon { background:#F0EDFF; color:#7869C0; }
        .metric-mint { color:#55A88C; }.metric-mint .juzi-progress-metric-icon { background:#E5F5ED; color:#438E76; }
        .metric-peach { color:#E58A6D; }.metric-peach .juzi-progress-metric-icon { background:#FFF0E9; color:#D67D60; }
        .metric-blue { color:#6796C3; }.metric-blue .juzi-progress-metric-icon { background:#EAF3FB; color:#5C87B2; }
        .juzi-progress-panel { min-width:0; padding:22px; border:1px solid #E2EAE6; border-radius:24px; background:#fff; box-shadow:0 9px 28px rgba(31,65,57,.05); }
        .juzi-progress-section-heading { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-bottom:17px; }
        .juzi-progress-section-heading h3,.juzi-sentence-panel h3 { margin:5px 0 3px; color:#243C45; font-size:18px; letter-spacing:-.02em; }
        .juzi-progress-section-heading p,.juzi-sentence-panel p { margin:0; color:#879597; font-size:11px; line-height:1.6; }
        .juzi-week-total { display:flex; align-items:baseline; gap:4px; padding:8px 12px; border-radius:14px; background:#EEF7F2; color:#4C967D; }.juzi-week-total strong { font-size:24px; }.juzi-week-total span { font-size:10px; }
        .juzi-week-days { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:9px; }
        .juzi-week-day { display:flex; flex-direction:column; align-items:center; gap:8px; padding:12px 5px; border-radius:16px; background:#F7F9F7; color:#91A09D; }
        .juzi-week-day>span { font-size:10px; font-weight:750; }.juzi-week-day>div { display:grid; place-items:center; width:38px; height:38px; border-radius:14px; background:#E9EFEC; color:#AAB8B2; }
        .juzi-week-day.is-active { color:#3F9277; background:#EFF8F2; }.juzi-week-day.is-active>div { background:linear-gradient(145deg,#BDE8D3,#78C4A4); color:#246C59; box-shadow:0 5px 12px rgba(83,167,132,.16); }
        .juzi-week-day.is-today { outline:2px solid #E9B27D; outline-offset:1px; }.juzi-week-day small { font-size:9px; color:#9AA8A4; }.juzi-week-empty { width:7px; height:7px; border-radius:50%; background:#C8D2CD; }
        .juzi-week-note { display:flex; align-items:center; gap:8px; margin-top:14px; padding:11px 13px; border-radius:13px; background:#FFF8ED; color:#8B7558; font-size:11px; }.juzi-week-spark { color:#E39A5D; font-size:16px; }
        .juzi-milestone-count { padding:7px 11px; border-radius:20px; background:#F0EDFF; color:#7667B7; font-size:10px; font-weight:800; }
        .juzi-milestone-road { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:8px; position:relative; }
        .juzi-milestone-road::before { content:""; position:absolute; left:8%; right:8%; top:20px; height:3px; border-radius:5px; background:#E9EEEB; }
        .juzi-milestone { position:relative; z-index:1; display:flex; flex-direction:column; align-items:center; text-align:center; gap:9px; min-width:0; }
        .juzi-milestone-node { display:grid; place-items:center; width:42px; height:42px; border:3px solid #fff; border-radius:50%; background:#E8EEEB; color:#96A49E; box-shadow:0 0 0 1px #DDE6E1; font-size:12px; font-weight:850; }
        .juzi-milestone.is-reached .juzi-milestone-node { background:linear-gradient(145deg,#BFE8D3,#6FBF9D); color:#236C55; box-shadow:0 0 0 1px #9DD6BA,0 5px 14px rgba(84,164,128,.17); }
        .juzi-milestone.is-current .juzi-milestone-node { background:#FFF0E5; color:#D17F5C; box-shadow:0 0 0 2px #F1B38D,0 0 0 7px #FFF5EE; }
        .juzi-milestone-copy strong { display:block; color:#344B50; font-size:12px; }.juzi-milestone-copy small { display:block; margin-top:3px; color:#96A29F; font-size:9px; line-height:1.5; }
        .juzi-progress-bottom { display:grid; grid-template-columns:1.05fr .95fr; gap:14px; }
        .juzi-review-count { display:grid; place-items:center; min-width:40px; height:40px; border-radius:14px; background:#FFF0E8; color:#D67D60; font-size:19px; font-weight:850; }
        .juzi-review-words { display:flex; flex-wrap:wrap; gap:7px; margin:12px 0 16px; }.juzi-review-words span { display:grid; place-items:center; min-width:43px; height:42px; padding:0 8px; border:1px solid #E3EAE5; border-radius:12px; background:#F7FAF7; color:#315C57; font:700 19px 'Noto Serif SC',serif; }
        .juzi-progress-action { display:inline-flex; align-items:center; gap:8px; border:0; border-radius:12px; padding:10px 14px; background:#176B67; color:#fff; font-size:11px; font-weight:800; cursor:pointer; box-shadow:0 5px 13px rgba(23,107,103,.16); }
        .juzi-progress-empty { display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:130px; gap:5px; color:#5D9C81; }.juzi-progress-empty>span { font-size:26px; }.juzi-progress-empty strong { color:#49645B; font-size:12px; }.juzi-progress-empty small { color:#9AA7A1; font-size:10px; }
        .juzi-sentence-panel { background:linear-gradient(145deg,#F5F3FF,#F2FAF6); border-color:#E4E2F2; }.juzi-sentence-panel .juzi-progress-kicker { color:#8A7BC6; }.juzi-sentence-visual { display:flex; gap:7px; margin:18px 0; }.juzi-sentence-visual span { display:grid; place-items:center; width:39px; height:43px; border-radius:12px; background:#fff; color:#4B7770; font:700 21px 'Noto Serif SC',serif; box-shadow:0 4px 12px rgba(65,85,95,.07); transform:rotate(-3deg); }.juzi-sentence-visual span:nth-child(even) { transform:rotate(4deg) translateY(4px); background:#FFF4E9; color:#C47B60; }
        @media (max-width:850px) { .juzi-progress-metrics { grid-template-columns:repeat(2,minmax(0,1fr)); }.juzi-progress-orbit { flex-basis:170px; transform:scale(.82); margin-right:-12px; }.juzi-progress-bottom { grid-template-columns:1fr; } }
        @media (max-width:600px) { .juzi-progress-hero { min-height:0; padding:22px; }.juzi-progress-orbit { position:absolute; right:-50px; bottom:-45px; width:160px; height:160px; opacity:.18; transform:scale(.8); }.juzi-progress-hero-copy { width:100%; }.juzi-progress-hero h2 { max-width:90%; font-size:24px; }.juzi-progress-total strong { font-size:52px; }.juzi-progress-metrics { gap:9px; }.juzi-progress-metric { padding:14px; border-radius:17px; }.juzi-progress-metric strong { font-size:27px; }.juzi-progress-panel { padding:17px; border-radius:19px; }.juzi-week-days { gap:5px; }.juzi-week-day { padding:9px 2px; border-radius:12px; gap:6px; }.juzi-week-day>div { width:31px; height:31px; border-radius:11px; }.juzi-week-day small { font-size:8px; }.juzi-milestone-road { gap:3px; }.juzi-milestone-node { width:35px; height:35px; }.juzi-milestone-road::before { top:17px; }.juzi-milestone-copy strong { font-size:10px; }.juzi-milestone-copy small { font-size:8px; } }
        @media (prefers-reduced-motion: reduce) { .juzi-progress-orbit-ring,.juzi-progress-orbit-core { animation:none !important; } }

        
        /* Juzi signature interactions */
        .juzi-today-progress { min-width:112px; display:grid; grid-template-columns:1fr auto; align-items:center; gap:4px 9px; padding:7px 10px; border-radius:13px; background:linear-gradient(135deg,#EDF7F1,#F2F0FF); color:#527A70; font-size:10px; font-weight:800; }
        .juzi-today-progress strong { color:#176B67; font-size:13px; }
        .juzi-today-progress i { grid-column:1/-1; height:5px; overflow:hidden; border-radius:20px; background:#DCE9E2; }
        .juzi-today-progress i b { display:block; height:100%; border-radius:20px; background:linear-gradient(90deg,#69B99C,#8D9BDA); transition:width .55s cubic-bezier(.2,.8,.2,1); }
        .juzi-task-row { position:relative; overflow:hidden; transition:background .2s ease, transform .2s ease, padding .2s ease !important; }
        .juzi-task-row:hover { background:linear-gradient(90deg,#F0F8F3,#F7F6FF) !important; transform:translateX(3px) !important; }
        .juzi-task-row:active { transform:scale(.99) !important; }
        .juzi-task-row:focus-visible,.juzi-vocab-chip:focus-visible { outline:3px solid rgba(23,107,104,.28); outline-offset:3px; }
        .juzi-vocab-chip { position:relative; transition:transform .2s ease, box-shadow .2s ease, border-color .2s ease !important; }
        .juzi-vocab-chip:hover { transform:translateY(-4px) rotate(-1deg) !important; border-color:#83BCA4 !important; box-shadow:0 9px 18px rgba(54,111,91,.12) !important; }
        .juzi-vocab-chip:nth-child(3n):hover { transform:translateY(-4px) rotate(1deg) !important; }
        .juzi-weekly-card .juzi-week-dot { transition:transform .2s ease, box-shadow .2s ease; }
        .juzi-weekly-card:hover { background:linear-gradient(135deg,#FFFFFF,#F6FBF7) !important; }
        .juzi-journey-card { background:radial-gradient(circle at 95% 10%,rgba(161,123,193,.10),transparent 24%),linear-gradient(135deg,#FFFFFF,#F7FAF6) !important; }
        .juzi-journey-card:hover { border-color:#B9D8C8 !important; }
        .juzi-home > section:nth-child(2) { background:linear-gradient(145deg,#FFFFFF 0%,#F8FBF8 100%) !important; }
        .juzi-home > section:nth-child(3) { background:radial-gradient(circle at 92% 8%,rgba(240,138,104,.10),transparent 24%),linear-gradient(145deg,#FFFFFF,#F7F5FF) !important; }
        .juzi-home > section:nth-child(4) { background:radial-gradient(circle at 100% 0%,rgba(104,169,133,.14),transparent 28%),linear-gradient(145deg,#F1F5E9,#FFFCF4) !important; }
        .juzi-home > section:nth-child(5) { background:radial-gradient(circle at 95% 8%,rgba(240,138,104,.14),transparent 26%),#FFFFFF !important; }
        .juzi-home > section:nth-child(6) { background:linear-gradient(110deg,#F7FAF8,#F1F5FF) !important; }
        .juzi-home > section:nth-child(7) { background:linear-gradient(135deg,#FFFFFF,#F4FAF6) !important; }
        .juzi-home > section:nth-child(8) { background:radial-gradient(circle at 100% 0%,rgba(161,123,193,.12),transparent 25%),#FFFFFF !important; }
        .juzi-tabs button[aria-current="page"] { position:relative; }
        .juzi-tabs button[aria-current="page"]::after { content:""; position:absolute; width:5px; height:5px; right:9px; top:9px; border-radius:50%; background:#F08A68; box-shadow:0 0 0 3px rgba(240,138,104,.13); }
        @media (max-width:640px) { .juzi-today-progress { min-width:104px; } .juzi-task-row { padding:10px 7px !important; } }
        @media (prefers-reduced-motion: reduce) { .juzi-task-row,.juzi-vocab-chip,.juzi-today-progress i b { transition:none !important; } }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      <div className="juzi-shell" style={{ maxWidth: "1120px", margin: "0 auto", padding: "clamp(16px, 3.5vw, 32px) clamp(12px, 3vw, 24px) 64px" }}>
        {/* Header */}
        <div className="juzi-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <img
              src="/juzi-logo.svg"
              alt="Juzi Chinese learning"
              width="58"
              height="58"
              style={{ width: "58px", height: "58px", borderRadius: "15px", flexShrink: 0, boxShadow: "0 5px 16px rgba(23,107,104,0.16)" }}
            />
            <div>
              <h1 style={{ fontFamily: "'Inter', 'Noto Sans Thai', sans-serif", fontSize: "27px", fontWeight: 800, letterSpacing: "-1px", margin: 0, color: C.seal }}>
                Juzi <span style={{ color: C.muted, fontWeight: 600, fontSize: "14px", letterSpacing: "0", fontFamily: "'Noto Sans Thai', sans-serif" }}>· พื้นที่เรียนภาษาจีนของคุณ</span>
              </h1>
              <p style={{ margin: "4px 0 0", fontSize: "13.5px", color: C.inkSoft }}>
                เรียนทีละนิด ทบทวนได้ทุกวัน และเห็นพัฒนาการของตัวเอง
              </p>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", justifyContent: "flex-end" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", color: cloudStatus === "online" ? C.jade : C.inkSoft }}>
              {cloudStatus === "online" ? <Cloud size={13} /> : <CloudOff size={13} />}
              {cloudStatus === "online" ? "บันทึกออนไลน์" : cloudStatus === "local" ? "เก็บในเครื่อง" : cloudStatus === "error" ? "ซิงก์มีปัญหา" : "กำลังเชื่อมต่อ"}
            </div>
            <button onClick={() => setShowSaved((s) => !s)} style={sealBtnOutline(showSaved)}>
            <BookMarked size={15} />
            ตำราคำศัพท์ {savedLoaded ? `(${savedWords.length})` : ""}
          </button>
        </div>
      </div>

        {showSaved && (
          <div style={cardBox()}>
            {!savedLoaded ? (
              <div style={{ fontSize: "13.5px", color: C.inkSoft }}>กำลังโหลด…</div>
            ) : savedWords.length === 0 ? (
              <div style={{ fontSize: "13.5px", color: C.inkSoft }}>ยังไม่มีคำศัพท์ที่บันทึกไว้ — กดรูปดาวบนการ์ดคำเพื่อบันทึก</div>
            ) : (
              <>
                <button onClick={() => startFlashcards(false)} style={{ ...sealBtnFilled(), marginBottom: "12px" }}>
                  <GraduationCap size={15} /> เล่นแฟลชการ์ด ({savedWords.length} คำ)
                </button>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <div style={{ position: "relative", flex: "1 1 220px" }}>
                      <Search size={14} style={{ position: "absolute", left: 10, top: 11, color: C.faint }} />
                      <input value={wordSearch} onChange={(e) => setWordSearch(e.target.value)} placeholder="ค้นหาคำศัพท์ / pinyin / ความหมาย"
                        style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px 8px 30px", border: "1px solid #D5E2DE", borderRadius: 4, background: "#F4F8F6", color: C.ink }} />
                    </div>
                    <select value={hskFilter} onChange={(e) => setHskFilter(e.target.value)} style={{ border: "1px solid #D5E2DE", borderRadius: 4, background: "#F4F8F6", color: C.ink, padding: "8px 10px" }}>
                      <option value="all">ทุกระดับ HSK</option>
                      {[1,2,3,4,5,6].map((n) => <option key={n} value={String(n)}>HSK {n}</option>)}
                      <option value="unknown">ยังไม่ระบุ HSK</option>
                    </select>
                    <button onClick={() => setHideMeaning((h) => !h)} style={sealBtnOutline(hideMeaning, { padding: "8px 12px", fontSize: "12.5px" })}>
                      {hideMeaning ? "แสดงคำตอบ" : "ซ่อนคำตอบ"}
                    </button>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  {filteredSavedWords.map((w, i) => {
                    const k = wordKey(w);
                    const open = expandedKey === k;
                    const covered = hideMeaning && !open;
                    const bd = breakdowns[k];
                    const ex = typeof w.example === "string" ? { hanzi: w.example } : w.example;
                    const chip = isDue(w) ? "ครบกำหนดแล้ว" : nextDueText(w);
                    return (
                      <div key={k + i} style={{ borderBottom: `1px solid ${C.cardEdge}` }}>
                        <div
                          className="cj-word"
                          role="button"
                          tabIndex={0}
                          aria-expanded={open}
                          onClick={() => toggleExpand(w)}
                          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleExpand(w); } }}
                          style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 4px", cursor: "pointer", flexWrap: "wrap" }}
                        >
                          <div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "19px", minWidth: "44px" }}>{w.hanzi}</div>
                          <ToneMark tone={w.tone} />
                          <div style={{ fontSize: "14px", color: TONE_COLORS[w.tone] || TONE_COLORS[5], minWidth: "70px" }}>{w.pinyin}</div>
                          <div style={{ fontSize: "13.5px", color: C.inkSoft, flex: 1, minWidth: "120px" }}>
                            {covered ? "แตะเพื่อดูคำตอบ" : w.thai}
                          </div>
                          {w.hsk && <span style={{ fontSize: "10px", color: C.indigo, border: "1px solid " + C.indigo, padding: "2px 5px", borderRadius: 3 }}>HSK {w.hsk}</span>}
                          {isDue(w) && <span style={{ fontSize: "10px", color: C.seal, fontWeight: 700 }}>●ครบกำหนด</span>}
                          <span style={{ color: C.faint, fontSize: "11px" }}>{open ? "▲" : "▼"}</span>
                        </div>

                        {open && (
                          <div onClick={(e) => e.stopPropagation()} style={{ margin: "0 0 12px", padding: "14px", background: "#F4F8F6", border: `1px solid ${C.cardEdge}`, borderRadius: "4px" }}>
                            <div style={{ display: "flex", alignItems: "baseline", gap: "10px", flexWrap: "wrap" }}>
                              <span style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "30px", fontWeight: 700 }}>{w.hanzi}</span>
                              <span style={{ color: C.indigo, fontSize: "14px" }}>{w.pinyin}</span>
                              <span style={{ color: C.inkSoft, fontSize: "14px" }}>{w.thai}</span>
                            </div>
                            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "9px" }}>
                              {w.pos && <span style={{ fontSize: "11px", border: `1px solid ${C.cardEdge}`, padding: "3px 7px", borderRadius: 3 }}>词性 {w.pos}</span>}
                              {w.hsk && <span style={{ fontSize: "11px", border: `1px solid ${C.indigo}`, color: C.indigo, padding: "3px 7px", borderRadius: 3 }}>HSK {w.hsk}</span>}
                              {w.role && <span style={{ fontSize: "11px", border: `1px solid ${C.cardEdge}`, padding: "3px 7px", borderRadius: 3 }}>{w.role}</span>}
                            </div>
                            {ex?.hanzi && (
                              <div style={{ marginTop: "11px", padding: "10px", borderLeft: `3px solid ${C.gold}` }}>
                                <div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "16px" }}>{ex.hanzi}</div>
                                {ex.pinyin && <div style={{ color: C.indigo, fontSize: "12px", marginTop: "3px" }}>{ex.pinyin}</div>}
                                {ex.thai && <div style={{ color: C.inkSoft, fontSize: "12px", marginTop: "3px" }}>{ex.thai}</div>}
                              </div>
                            )}
                            <div style={{ marginTop: "10px", fontSize: "11.5px", color: C.inkSoft }}>
                              บันทึกเมื่อ {w.savedAt || "-"} · ทบทวนแล้ว {w.reviewCount || 0} ครั้ง · {chip}
                            </div>
                            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "12px" }}>
                              <button onClick={() => markReviewed(w)} style={sealBtnFilled()}><GraduationCap size={14} />ทบทวนแล้ว</button>
                              <button onClick={() => { setInput(w.hanzi); setActiveTab("parse"); setShowSaved(false); }} style={sealBtnOutline(false)}><Scroll size={14} />นำไปแยกคำ</button>
                              <button onClick={() => { if (window.confirm(`ลบ "${w.hanzi}" ออกจากคำที่บันทึกไว้หรือไม่?`)) removeSaved(w); }} style={sealBtnOutline(false)}><X size={14} />ลบคำนี้</button>
                            </div>
                            <div style={{ marginTop: "14px", borderTop: `1px solid ${C.cardEdge}`, paddingTop: "12px" }}>
                              {!bd && (
                                <button onClick={() => loadBreakdown(w)} style={sealBtnOutline(false)}>
                                  <Puzzle size={14} />แยกส่วนประกอบตัวอักษร
                                </button>
                              )}
                              {bd?.status === "loading" && (
                                <div style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "12px", color: C.inkSoft }}>
                                  <Loader2 size={14} style={{ animation: "spin 0.9s linear infinite" }} />กำลังวิเคราะห์ตัวอักษร…
                                </div>
                              )}
                              {bd?.status === "error" && (
                                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                                  <span style={{ fontSize: "12px", color: C.seal }}>วิเคราะห์ไม่สำเร็จ</span>
                                  <button onClick={() => { setBreakdowns((prev) => { const next = { ...prev }; delete next[k]; return next; }); loadBreakdown(w); }} style={sealBtnOutline(false, { padding: "6px 10px", fontSize: "11.5px" })}>ลองใหม่</button>
                                </div>
                              )}
                              {bd?.status === "done" && <BreakdownView chars={bd.chars} />}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Tabs */}
        <nav className="juzi-tabs" aria-label="เมนูหลัก">
          <button onClick={() => setActiveTab("home")} aria-current={activeTab === "home" ? "page" : undefined} style={tabStyle(activeTab === "home")}><LayoutDashboard size={17} /><span>หน้าแรก</span></button>
          <button onClick={() => setActiveTab("parse")} aria-current={activeTab === "parse" ? "page" : undefined} style={tabStyle(activeTab === "parse")}><Scroll size={17} /><span>แกะประโยค</span></button>
          <button onClick={() => setActiveTab("quiz")} aria-current={activeTab === "quiz" ? "page" : undefined} style={tabStyle(activeTab === "quiz")}><HelpCircle size={17} /><span>ฝึกจำ</span></button>
          <button onClick={() => setActiveTab("dashboard")} aria-current={activeTab === "dashboard" ? "page" : undefined} style={tabStyle(activeTab === "dashboard")}><Target size={17} /><span>เส้นทาง</span></button>
        </nav>

        {activeTab === "home" && (
          <div className="juzi-home" style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
            <section className="juzi-home-hero" style={{ ...cardBox({ padding: "clamp(22px,3.5vw,38px)", borderRadius: "30px" }), position: "relative", overflow: "hidden" }}>
              <div className="juzi-hero-art" aria-hidden="true">
                <div className="juzi-hero-orbit" />
                <div className="juzi-hero-character">学</div>
                <div className="juzi-hero-sticker">每天进步一点 ✦</div>
              </div>
              <div className="juzi-hero-copy">
                <div style={{ fontSize: "12px", color: C.gold, fontWeight: 800, letterSpacing: ".08em" }}>{greeting} · 每天进步一点</div>
                <h2 style={{ margin: "8px 0 5px", fontSize: "clamp(21px, 4vw, 28px)", lineHeight: 1.35, color: C.ink }}>วันนี้มาเก็บภาษาจีนเพิ่มอีกนิดกัน</h2>
                <p style={{ margin: 0, color: C.inkSoft, fontSize: "13px", lineHeight: 1.65 }}>ไม่ต้องรีบ แค่เข้าใจเพิ่มอีกหนึ่งคำหรือหนึ่งประโยค ก็ถือว่าได้ก้าวไปข้างหน้าแล้ว</p>
                <div style={{ display: "flex", alignItems: "center", gap: "7px", marginTop: "12px", color: C.jade, fontSize: "12px", fontWeight: 650 }}>
                  <span aria-hidden="true" style={{ width: "7px", height: "7px", borderRadius: "50%", background: C.jade, boxShadow: "0 0 0 4px rgba(77,125,91,.10)" }} />
                  {todayMessage}
                </div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "16px" }}>
                  <button onClick={() => setActiveTab("parse")} style={sealBtnFilled({ padding: "10px 15px" })}>มาแกะประโยคกัน <ArrowRight size={15} /></button>
                  {dueWords.length > 0 && <button onClick={() => startFlashcards(true)} style={sealBtnOutline(false, { padding: "10px 13px", background: "rgba(255,255,255,.55)" })}>ทบทวน {dueWords.length} คำ</button>}
                </div>
              </div>
            </section>

            <section className="juzi-journey-card" style={cardBox({ padding: "18px", borderRadius: "12px" })}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap", marginBottom: "14px" }}>
                <div><div style={{ fontSize: "15px", fontWeight: 800 }}>แผนเล็ก ๆ ของวันนี้</div><div style={{ fontSize: "11px", color: C.inkSoft, marginTop: "3px" }}>เลือกทำตามเวลาที่มี ทีละอย่างก็พอ</div></div>
                <div className="juzi-today-progress"><span>{completedTasks}/3 เสร็จแล้ว</span><strong>{dailyCompletion}%</strong><i><b style={{ width: `${dailyCompletion}%` }} /></i></div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "13px" }}>
                {dailyTasks.map((task) => {
                  const progress = Math.min(100, Math.round((task.done / task.goal) * 100));
                  const complete = task.done >= task.goal;
                  return <button key={task.label} onClick={task.action} className="juzi-task-row" style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 10px", border: 0, background: "transparent", borderRadius: "14px", cursor: "pointer", color: C.ink }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "9px" }}>
                      <span style={{ width: "25px", height: "25px", borderRadius: "50%", display: "grid", placeItems: "center", background: complete ? "#DCEFE8" : "#EAF2EF", color: complete ? C.jade : C.gold, flexShrink: 0 }}>{complete ? <Check size={14} /> : <span style={{ fontSize: "11px", fontWeight: 800 }}>{task.done}/{task.goal}</span>}</span>
                      <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: "13px", fontWeight: 750 }}>{task.label}</span><span style={{ display: "block", fontSize: "11px", color: C.inkSoft, marginTop: "2px" }}>{complete ? "ทำสำเร็จแล้ว เยี่ยมมาก!" : task.detail}</span></span>
                      <ArrowRight size={15} color={C.faint} />
                    </div>
                    <div style={{ height: "5px", background: "#E4EEEA", borderRadius: "9px", overflow: "hidden", margin: "8px 0 0 34px" }}><div style={{ height: "100%", width: progress + "%", background: complete ? C.jade : C.gold, borderRadius: "9px", transition: "width .35s ease" }} /></div>
                  </button>;
                })}
              </div>
            </section>

            <section style={{ ...cardBox({ padding: "20px", borderRadius: "12px" }), background: "linear-gradient(145deg, #FFFFFF, #F3F8F5)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                <div style={{ fontSize: "12px", color: C.gold, fontWeight: 800, letterSpacing: ".06em" }}>ประโยคติดกระเป๋า · 每日一句</div>
                <button onClick={() => speakChinese(dailySentence.hanzi)} aria-label="ฟังประโยคประจำวัน" style={sealBtnOutline(false, { padding: "7px 10px", borderRadius: "20px" })}><Volume2 size={15} /> ฟังเสียง</button>
              </div>
              <div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "clamp(25px, 5vw, 34px)", textAlign: "center", lineHeight: 1.6, padding: "12px 0", color: C.seal }}>{dailySentence.hanzi}</div>
              <div style={{ textAlign: "center", fontSize: "13px", color: C.indigo }}>{dailySentence.pinyin}</div>
              <div style={{ textAlign: "center", fontSize: "14px", marginTop: "5px" }}>{dailySentence.thai}</div>
              <div style={{ marginTop: "13px", borderTop: `1px solid ${C.cardEdge}`, paddingTop: "11px", fontSize: "12px", color: C.inkSoft, lineHeight: 1.6 }}>จำเพิ่มอีกนิด · {dailySentence.note}</div>
              <button onClick={() => { setInput(dailySentence.hanzi); setActiveTab("parse"); }} style={{ marginTop: "12px", border: 0, background: "transparent", color: C.seal, padding: "3px 0", fontWeight: 750, fontSize: "12px", cursor: "pointer" }}>ลองแยกประโยคนี้ <ArrowRight size={13} style={{ verticalAlign: "middle" }} /></button>
            </section>


            <section style={{ ...cardBox({ padding: "18px", borderRadius: "12px" }), background: "linear-gradient(145deg, #F1F5E9, #FFFCF4)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontSize: "12px", color: C.jade, fontWeight: 850, letterSpacing: ".05em" }}>我的词库</div>
                  <div style={{ fontSize: "15px", fontWeight: 800, marginTop: "4px" }}>กล่องคำของฉัน</div>
                  <div style={{ fontSize: "11px", color: C.inkSoft, marginTop: "3px" }}>คำที่คุณเก็บไว้ระหว่างทาง กลับมาหยิบไปใช้ได้ทุกเมื่อ</div>
                </div>
                <span style={{ fontSize: "11px", color: C.jade, fontWeight: 750 }}>{savedWords.length} คำ</span>
              </div>
              {personalVocabulary.length ? (
                <>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "14px" }}>
                    {personalVocabulary.map((word) => (
                      <button key={wordKey(word)} onClick={() => openPreview(word)} className="juzi-vocab-chip" style={{ border: "1px solid #C9D9C2", background: "rgba(255,255,255,.72)", borderRadius: "12px", padding: "8px 11px", textAlign: "left", cursor: "pointer", color: C.ink }}>
                        <span style={{ display: "block", fontFamily: "'Noto Serif SC', serif", fontSize: "19px" }}>{word.hanzi}</span>
                        <span style={{ display: "block", color: C.inkSoft, fontSize: "10px", marginTop: "2px" }}>{word.thai || word.pinyin}</span>
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setShowSaved(true)} style={{ marginTop: "12px", border: 0, background: "transparent", padding: 0, color: C.jade, fontWeight: 750, fontSize: "12px", cursor: "pointer" }}>เปิดกล่องคำทั้งหมด <ArrowRight size={13} style={{ verticalAlign: "middle" }} /></button>
                </>
              ) : (
                <div style={{ marginTop: "13px", padding: "12px", background: "rgba(255,255,255,.65)", borderRadius: "9px", fontSize: "12px", color: C.inkSoft, lineHeight: 1.6 }}>
                  คำแรกของคุณยังรออยู่ ลองแยกประโยคแล้วกดบันทึกคำศัพท์ที่อยากจำไว้
                  <button onClick={() => setActiveTab("parse")} style={{ display: "block", marginTop: "8px", border: 0, background: "transparent", color: C.jade, padding: 0, fontWeight: 750, cursor: "pointer" }}>ไปแยกประโยค <ArrowRight size={13} style={{ verticalAlign: "middle" }} /></button>
                </div>
              )}
            </section>

            <section style={{ ...cardBox({ padding: "18px", borderRadius: "12px" }), borderLeft: "4px solid " + C.gold }}>
              <div style={{ fontSize: "11px", color: C.gold, fontWeight: 850, letterSpacing: ".06em" }}>คำจีนใกล้ตัว · 每日发现</div>
              <div style={{ fontSize: "15px", fontWeight: 800, marginTop: "5px" }}>{dailyDiscovery.title}</div>
              <div style={{ textAlign: "center", padding: "10px 0 4px" }}>
                <div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "clamp(27px, 5vw, 34px)", color: C.seal }}>{dailyDiscovery.hanzi}</div>
                <div style={{ fontSize: "13px", color: C.indigo, marginTop: "3px" }}>{dailyDiscovery.pinyin}</div>
                <div style={{ fontSize: "13px", marginTop: "3px" }}>{dailyDiscovery.thai}</div>
              </div>
              <div style={{ background: "#EAF2EF", padding: "10px 12px", borderRadius: "8px", marginTop: "10px" }}>
                <div style={{ fontSize: "11px", color: C.inkSoft }}>ลองใช้ในประโยค</div>
                <div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "19px", marginTop: "3px" }}>{dailyDiscovery.example}</div>
                <div style={{ fontSize: "11px", color: C.inkSoft, marginTop: "2px" }}>{dailyDiscovery.exampleThai}</div>
              </div>
              <p style={{ fontSize: "12px", color: C.inkSoft, lineHeight: 1.65, margin: "10px 0 0" }}>{dailyDiscovery.note}</p>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "12px" }}>
                <button onClick={() => speakChinese(dailyDiscovery.example)} style={sealBtnOutline(false, { padding: "8px 11px" })}><Volume2 size={14} /> ฟังเสียง</button>
                <button onClick={() => { setInput(dailyDiscovery.example); setActiveTab("parse"); }} style={sealBtnFilled({ padding: "8px 11px" })}>ลองแยกประโยค <ArrowRight size={14} /></button>
              </div>
            </section>

            <section style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "9px" }}>
              <div style={cardBox({ padding: "13px 10px", borderRadius: "10px", textAlign: "center" })}><div style={{ fontSize: "23px", fontWeight: 850, color: C.indigo }}>{savedWords.length}</div><div style={{ fontSize: "10px", color: C.inkSoft }}>คำที่เก็บไว้</div></div>
              <div style={cardBox({ padding: "13px 10px", borderRadius: "10px", textAlign: "center" })}><div style={{ fontSize: "23px", fontWeight: 850, color: C.jade }}>{stats.totalSentences || 0}</div><div style={{ fontSize: "10px", color: C.inkSoft }}>ประโยคที่แกะแล้ว</div></div>
              <div style={cardBox({ padding: "13px 10px", borderRadius: "10px", textAlign: "center" })}><div style={{ fontSize: "23px", fontWeight: 850, color: C.gold }}>{weeklyActivity}/7</div><div style={{ fontSize: "10px", color: C.inkSoft }}>วันที่ได้กลับมาเรียน</div></div>
            </section>

            <section className="juzi-weekly-card" style={cardBox({ padding: "16px 18px", borderRadius: "12px" })}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 800 }}>จังหวะการเรียนของฉัน</div>
                  <div style={{ fontSize: "11px", color: C.inkSoft, marginTop: "3px" }}>ดูวันที่คุณได้กลับมาฝึกใน 7 วันที่ผ่านมา</div>
                </div>
                <span style={{ fontSize: "11px", color: C.jade, fontWeight: 750 }}>{weeklyActivity} วัน</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: "7px", marginTop: "14px" }}>
                {weekStrip.map((day) => (
                  <div key={day.key} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "7px" }}>
                    <span style={{ fontSize: "10px", color: day.today ? C.seal : C.inkSoft, fontWeight: day.today ? 800 : 500 }}>{day.label}</span>
                    <span title={day.key} style={{ width: "25px", height: "25px", borderRadius: "50%", display: "grid", placeItems: "center", border: day.today ? `2px solid ${C.gold}` : "1px solid transparent", background: day.active ? "#DCEFE8" : "#F4EFDF", color: day.active ? C.jade : C.faint, fontSize: "11px", fontWeight: 800 }}>
                      {day.active ? <Check size={13} /> : "·"}
                    </span>
                  </div>
                ))}
              </div>
            </section>
            <section style={cardBox({ padding: "18px", borderRadius: "12px" })}>
              <div style={{ display: "flex", alignItems: "center", gap: "9px" }}>
                <span style={{ width: "34px", height: "34px", display: "grid", placeItems: "center", borderRadius: "10px", background: "#EAF2EF", color: C.gold }}><Sprout size={18} /></span>
                <div>
                  <div style={{ fontSize: "14px", fontWeight: 800 }}>ทุกก้าวที่เรียนรู้ · 学习旅程</div>
                  <div style={{ fontSize: "11px", color: C.inkSoft, marginTop: "2px" }}>{stats.totalSentences || 0} ประโยคที่ได้เรียน · {savedWords.length} คำศัพท์ที่สะสม</div>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", marginTop: "15px", fontSize: "11px" }}>
                <span style={{ fontWeight: 750, color: C.jade }}>{previousMilestone ? "ผ่านหมุดหมาย " + previousMilestone.label : "เริ่มต้นเส้นทาง"}</span>
                <span style={{ color: C.inkSoft }}>เป้าหมายถัดไป: {nextMilestone.label}</span>
              </div>
              <div style={{ height: "8px", background: "#E4EEEA", borderRadius: "10px", overflow: "hidden", marginTop: "8px" }}>
                <div style={{ width: milestoneProgress + "%", height: "100%", background: "linear-gradient(90deg, #8EAD83, #C4A45A)", borderRadius: "10px", transition: "width .4s ease" }} />
              </div>
              <div style={{ fontSize: "11px", color: C.inkSoft, marginTop: "8px", lineHeight: 1.6 }}>{savedWords.length >= 100 ? "คุณสะสมคำศัพท์ครบ 100 คำแล้ว เยี่ยมมาก!" : nextMilestone.detail + " · อีก " + Math.max(0, nextMilestone.target - savedWords.length) + " คำ"}</div>
            </section>
            {dueWords.length > 0 ? (
              <section style={{ ...cardBox({ padding: "16px", borderRadius: "12px" }), borderLeft: `4px solid ${C.gold}` }}>
                <div style={{ fontSize: "13px", fontWeight: 800 }}>คำที่ถึงเวลาทักทายอีกครั้ง · 复习时间 ({dueWords.length} คำ)</div>
                <div style={{ display: "flex", gap: "7px", flexWrap: "wrap", margin: "10px 0" }}>{dueWords.slice(0, 8).map((w) => <span key={wordKey(w)} style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "17px", background: "#F4F8F6", border: `1px solid ${C.cardEdge}`, borderRadius: "7px", padding: "4px 8px" }}>{w.hanzi}</span>)}</div>
                <button onClick={() => startFlashcards(true)} style={sealBtnFilled()}>เริ่มทบทวน <ArrowRight size={14} /></button>
              </section>
            ) : (
              <section style={{ ...cardBox({ padding: "15px", borderRadius: "12px" }), display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "25px" }}>🌱</span><div><div style={{ fontSize: "13px", fontWeight: 750 }}>พรุ่งนี้กลับมาเก็บอีกนิดกันนะ</div><div style={{ fontSize: "11px", color: C.inkSoft }}>บันทึกคำศัพท์จากประโยคที่คุณกำลังเรียน เพื่อสร้างคลังคำของตัวเอง</div></div>
              </section>
            )}
          </div>
        )}

        {activeTab === "parse" && (
          <div className="juzi-parse-view" style={{ marginTop: "20px" }}>
            <div className="juzi-parse-input" style={cardBox()}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px", color: C.inkSoft, fontSize: "13px", fontWeight: 600 }}>
                <Type size={16} color={C.seal} /> พิมพ์ประโยคภาษาจีน
              </div>
              <textarea
                className="cj-textarea"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    if (input.trim() && !loading) segment(input);
                  }
                }}
                placeholder="输入中文… เช่น 我明天要去图书馆看书。"
                rows={3}
                lang="zh"
                inputMode="text"
                enterKeyHint="go"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                style={{ width: "100%", boxSizing: "border-box", border: `1px solid ${C.cardEdge}`, borderRadius: "12px", outline: "none", resize: "vertical", minHeight: "104px", padding: "14px 16px", fontFamily: "'Noto Serif SC', serif", fontSize: "clamp(19px, 3vw, 23px)", lineHeight: 1.7, background: "#FFFCF5", color: C.ink, WebkitAppearance: "none" }}
              />
              <div style={{ marginTop: "10px", padding: "12px", background: "#F4F8F6", border: `1px solid ${C.cardEdge}`, borderRadius: "8px" }}>
                <div style={{ fontSize: "12px", fontWeight: 700, color: C.ink, marginBottom: "6px" }}>พิมพ์ภาษาจีนด้วย Pinyin</div>
                <input
                  type="text"
                  name="juzi-pinyin-input"
                  value={pinyinInput}
                  onChange={(e) => setPinyinInput(e.target.value.replace(/[^a-zA-ZüÜāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ\s']/g, "").toLowerCase())}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && pinyinCandidates.length) {
                      e.preventDefault();
                      setInput((v) => v ? v + pinyinCandidates[0] : pinyinCandidates[0]);
                      setPinyinInput("");
                    }
                  }}
                  placeholder="พิมพ์ได้เลย เช่น wo bu mingbai หรือ ni hao"
                  aria-label="พิมพ์ Pinyin เพื่อแปลงเป็นภาษาจีน"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  inputMode="text"
                  style={{ position: "relative", zIndex: 2, pointerEvents: "auto", display: "block", width: "100%", boxSizing: "border-box", padding: "11px 12px", border: `1px solid ${C.cardEdge}`, borderRadius: "6px", background: "#FFFCF5", color: C.ink, fontSize: "16px", lineHeight: 1.5 }}
                />
                {pinyinLoading && <div style={{ fontSize: "11px", color: C.inkSoft, marginTop: "8px" }}>กำลังค้นหาตัวเลือก…</div>}
                {pinyinError && !pinyinLoading && <div style={{ fontSize: "11px", color: C.inkSoft, marginTop: "8px" }}>{pinyinError}</div>}
                {pinyinCandidates.length > 0 && (
                  <div style={{ marginTop: "8px" }}>
                    <div style={{ fontSize: "10px", color: C.inkSoft, marginBottom: "6px" }}>เลือกคำหรือประโยคที่ต้องการ</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "7px" }}>
                      {pinyinCandidates.map((hanzi, i) => (
                        <button key={hanzi + i} type="button" onClick={() => { setInput((v) => v + hanzi); setPinyinInput(""); }}
                          style={{ padding: "7px 11px", border: `1px solid ${C.cardEdge}`, borderRadius: "6px", background: i === 0 ? "#E5EEDD" : C.card, color: C.ink, fontFamily: "'Noto Serif SC', serif", fontSize: "20px", cursor: "pointer" }}>
                          {hanzi}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div style={{ fontSize: "10.5px", color: C.inkSoft, marginTop: "6px" }}>พิมพ์ได้ทั้งคำและประโยค เว้นวรรคระหว่างคำ แล้วเลือกผลลัพธ์เพื่อเติมลงในช่องประโยค</div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "14px", gap: "12px", flexWrap: "wrap" }}>
                <button onClick={() => setInput(EXAMPLE_SENTENCE)} style={{ background: "none", border: "none", color: C.inkSoft, fontSize: "13px", cursor: "pointer", padding: "4px 0", textDecoration: "underline" }}>
                    ลองตัวอย่าง: {EXAMPLE_SENTENCE}
                </button>
                <button onClick={() => segment(input)} disabled={loading || !input.trim()} style={{ display: "flex", alignItems: "center", gap: "8px", background: !input.trim() ? C.faint : C.indigo, color: "#FFFFFF", border: "none", borderRadius: "4px", padding: "10px 18px", fontSize: "14.5px", fontWeight: 600, cursor: !input.trim() || loading ? "default" : "pointer" }}>
                  {loading ? (<><Loader2 size={16} style={{ animation: "spin 0.9s linear infinite" }} />กำลังแยกคำ</>) : (<>แยกคำ <ArrowRight size={16} /></>)}
                </button>
              </div>
            </div>

            {error && <p style={{ color: C.seal, fontSize: "14px", marginTop: "12px" }}>{error}</p>}

            {translation && (
              <div style={{ marginTop: "22px", opacity: revealed ? 1 : 0, transition: "opacity 0.4s ease" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  <div style={{ fontSize: "17px", fontWeight: 500, paddingLeft: "14px", borderLeft: `3px solid ${C.seal}`, flex: 1 }}>{translation}</div>
                  {words.length > 0 && <button type="button" onClick={() => { speakChinese(input.trim()); bumpDaily("listening"); }} aria-label="ฟังเสียงทั้งประโยค" style={{ minHeight: 42, display: "inline-flex", alignItems: "center", gap: 7, border: `1px solid ${C.cardEdge}`, borderRadius: 999, padding: "8px 13px", background: "#F4F8F6", color: C.seal, fontSize: 13, fontWeight: 700, cursor: "pointer" }}><Volume2 size={16}/> ฟังทั้งประโยค</button>}
                  {hsk && <span style={{ fontSize: "11px", fontWeight: 700, background: C.gold, color: "#2A2110", padding: "3px 9px", borderRadius: "3px", whiteSpace: "nowrap" }}>HSK {hsk}</span>}
                </div>
              </div>
            )}

            {pattern && (
              <div style={{ marginTop: "14px", paddingLeft: "14px", borderLeft: `3px solid ${C.indigo}`, opacity: revealed ? 1 : 0, transition: "opacity 0.4s ease 0.08s" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: C.inkSoft, marginBottom: "4px", flexWrap: "wrap" }}>
                  <GitBranch size={12} />โครงสร้างไวยากรณ์
                  {patternTag && <span style={{ background: C.card, border: `1px solid ${C.cardEdge}`, borderRadius: "3px", padding: "1px 7px", fontSize: "10.5px" }}>{patternTag}</span>}
                </div>
                <div style={{ fontSize: "14.5px", color: C.ink, lineHeight: 1.6 }}>{pattern}</div>
              </div>
            )}

            {words.length > 0 && (
              <div style={{ marginTop: "18px", display: "flex", alignItems: "center", flexWrap: "wrap", gap: "2px", opacity: revealed ? 1 : 0, transition: "opacity 0.4s ease 0.12s" }}>
                {words.map((w, i) => (
                  <React.Fragment key={i}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "3px", padding: "5px 9px", borderRadius: "4px", background: C.card, border: `1px solid ${ROLE_COLORS[w.role] || C.cardEdge}` }}>
                      <span style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "14px" }}>{w.hanzi}</span>
                      <span style={{ fontSize: "9.5px", color: ROLE_COLORS[w.role] || C.inkSoft, fontWeight: 600 }}>{w.role || "—"}</span>
                    </div>
                    {i < words.length - 1 && <span style={{ color: C.faint, fontSize: "13px", padding: "0 2px" }}>→</span>}
                  </React.Fragment>
                ))}
              </div>
            )}

            {words.length > 0 && (
              <div style={{ marginTop: "22px" }}>
                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "10px" }}>
                  <button type="button" onClick={saveAllNewWords} disabled={!words.some((w) => !isSaved(w))} style={{ minHeight: 44, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "10px 16px", border: 0, borderRadius: 12, background: words.some((w) => !isSaved(w)) ? C.seal : "#E8F2EE", color: words.some((w) => !isSaved(w)) ? "#FFFFFF" : C.inkSoft, fontSize: 13, fontWeight: 750, cursor: words.some((w) => !isSaved(w)) ? "pointer" : "default" }}>
                    <BookMarked size={16}/> {words.some((w) => !isSaved(w)) ? `บันทึกคำใหม่ทั้งหมด · ${words.filter((w) => !isSaved(w)).length} คำ` : "บันทึกคำในประโยคนี้ครบแล้ว"}
                  </button>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                {words.map((w, i) => {
                  const isActive = previewWord && wordKey(previewWord) === wordKey(w);
                  const saved = isSaved(w);
                  const roleColor = ROLE_COLORS[w.role] || C.cardEdge;
                  return (
                    <div key={i} className="cj-word" style={{ position: "relative", opacity: revealed ? 1 : 0, transition: `opacity 0.4s ease ${i * 40}ms, transform 0.15s ease`, background: isActive ? C.ink : C.card, border: `1px solid ${isActive ? C.ink : C.cardEdge}`, borderTop: `3px solid ${roleColor}`, borderRadius: "4px", minWidth: "96px", boxShadow: isActive ? `0 4px 0 rgba(33,30,26,0.25)` : `0 1px 0 ${C.cardEdge}` }}>
                      <button className="cj-star" onClick={() => toggleSave(w)} aria-label={saved ? `เอา ${w.hanzi} ออก` : `บันทึก ${w.hanzi}`} style={{ position: "absolute", top: "5px", right: "5px", background: "none", border: "none", cursor: "pointer", padding: "3px", display: "flex" }}>
                        <Star size={14} fill={saved ? C.seal : "none"} color={saved ? C.seal : isActive ? C.faint : C.cardEdge} />
                      </button>
                      <button onClick={() => openPreview(w)} style={{ background: "none", border: "none", cursor: "pointer", width: "100%", padding: "13px 16px 12px", textAlign: "center" }}>
                        <div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "26px", fontWeight: 700, color: isActive ? "#FFFFFF" : C.ink }}>{w.hanzi}</div>
                        <div style={{ display: "flex", justifyContent: "center", margin: "4px 0 2px" }}><ToneMark tone={w.tone} /></div>
                        <div style={{ fontSize: "15px", fontWeight: 500, color: isActive ? "#FFFFFF" : TONE_COLORS[w.tone] || TONE_COLORS[5] }}>{w.pinyin}</div>
                        <div style={{ fontSize: "13.5px", marginTop: "4px", color: isActive ? "#D9CBA0" : C.inkSoft }}>{w.thai}</div>
                        {w.pos && <div style={{ fontSize: "10.5px", marginTop: "5px", color: isActive ? C.faint : C.muted }}>{w.pos}</div>}
                        {w.role && <div style={{ fontSize: "10px", marginTop: "3px", fontWeight: 600, color: roleColor }}>{w.role}</div>}
                      </button>
                    </div>
                  );
                })}
                </div>
              </div>
            )}

            {rolesInSentence.length > 0 && (
              <div style={{ opacity: revealed ? 1 : 0, transition: "opacity 0.5s ease 0.3s", marginTop: "20px", display: "flex", flexWrap: "wrap", gap: "12px", fontSize: "12px", color: C.inkSoft }}>
                {rolesInSentence.map((r) => (
                  <div key={r} style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                    <span style={{ width: "9px", height: "9px", borderRadius: "2px", background: ROLE_COLORS[r], display: "inline-block" }} />{r}
                  </div>
                ))}
              </div>
            )}

            {previewWord && (
              <div className="juzi-word-sheet-backdrop" onClick={() => setPreviewWord(null)} style={{ position: "fixed", inset: 0, zIndex: 1200, display: "flex", alignItems: "flex-end", justifyContent: "center", padding: "0", background: "rgba(19,39,38,.48)", backdropFilter: "blur(3px)" }}>
              <div className="juzi-word-studio" role="dialog" aria-modal="true" aria-label={`รายละเอียดคำศัพท์ ${previewWord.hanzi}`} onClick={(e) => e.stopPropagation()} style={{ position: "relative", width: "min(100%, 760px)", maxHeight: "88vh", overflowY: "auto", overscrollBehavior: "contain", borderRadius: "24px 24px 0 0", border: "1px solid #DCE7E2", background: "#FFFFFF", boxShadow: "0 -18px 60px rgba(24,57,51,.2)", paddingBottom: "max(18px, env(safe-area-inset-bottom))" }}>
                <div style={{ position: "sticky", top: 0, zIndex: 5, display: "flex", justifyContent: "flex-end", padding: "10px 14px 0", background: "#FFFFFF" }}>
                  <button type="button" onClick={() => setPreviewWord(null)} aria-label="ปิดรายละเอียดคำศัพท์" style={{ width: 40, height: 40, borderRadius: 999, border: "1px solid #DCE7E2", background: "#F4F8F6", color: C.ink, display: "grid", placeItems: "center", cursor: "pointer" }}><X size={18}/></button>
                </div>
                <div className="juzi-word-hero" style={{ position: "relative", overflow: "hidden", padding: "clamp(22px,4vw,42px)", color: "#F9F8F1" }}>
                  <div style={{ position: "absolute", right: "-18px", bottom: "-78px", fontFamily: "'Noto Serif SC',serif", fontSize: "clamp(180px,30vw,300px)", lineHeight: 1, color: "rgba(255,255,255,.055)", pointerEvents: "none" }}>{previewWord.hanzi?.[0]}</div>
                  <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "20px", flexWrap: "wrap" }}>
                    <div><div style={{ fontSize: "11px", letterSpacing: ".18em", fontWeight: 800, color: "#B6D7C9" }}>✦ WORD LEARNING STUDIO · 字词探索</div>
                      <div style={{ display: "flex", alignItems: "center", gap: "22px", flexWrap: "wrap", marginTop: "16px" }}>
                        <span className="juzi-word-glyph" style={{ fontFamily: "'Noto Serif SC',serif", fontSize: "clamp(64px,12vw,104px)", lineHeight: 1.05, fontWeight: 700 }}>{previewWord.hanzi}</span>
                        <div><div style={{ fontSize: "clamp(19px,3vw,25px)", color: "#D8E9E1", fontWeight: 600 }}>{previewWord.pinyin}</div><div style={{ fontSize: "clamp(16px,2.5vw,21px)", marginTop: "5px" }}>{previewWord.thai}</div>{previewWord.pos && <div style={{ marginTop: "9px", color: "#B6D7C9", fontSize: "12px" }}>{previewWord.pos}</div>}</div>
                      </div>
                    </div>
                    <button onClick={() => speakChinese(previewWord.hanzi)} style={{ border: "1px solid rgba(255,255,255,.28)", background: "rgba(255,255,255,.12)", color: "white", borderRadius: "16px", padding: "12px 16px", display: "flex", gap: "8px", alignItems: "center", cursor: "pointer" }}><Volume2 size={17}/> ฟังเสียง</button>
                  </div>
                  <div style={{ position: "relative", marginTop: "24px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {["01 · เข้าใจความหมาย","02 · แกะโครงสร้าง","03 · ฝึกเขียนและจำ"].map((label)=><span key={label} className="juzi-word-step">{label}</span>)}
                  </div>
                </div>
                <div style={{ padding: "clamp(16px,3vw,30px)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: C.inkSoft, marginBottom: "10px" }}>
                  <Volume2 size={13} />ตัวอย่างประโยคของ「{previewWord.hanzi}」
                </div>
                <div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "19px", marginBottom: "4px" }}>{previewWord.example?.hanzi}</div>
                <div style={{ fontSize: "14.5px", color: C.indigo, marginBottom: "4px" }}>{previewWord.example?.pinyin}</div>
                <div style={{ fontSize: "14.5px", color: C.inkSoft }}>{previewWord.example?.thai}</div>
                <div style={{ margin: "16px 0" }}><InkDivider /></div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: C.inkSoft, marginBottom: "12px" }}>
                  <Puzzle size={13} />ส่วนประกอบตัวอักษรของ「{previewWord.hanzi}」
                </div>
                {(!activeBreakdown || activeBreakdown.status === "loading") && (
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13.5px", color: C.inkSoft }}>
                    <Loader2 size={14} style={{ animation: "spin 0.9s linear infinite" }} />กำลังแยกส่วนประกอบ…
                  </div>
                )}
                {activeBreakdown?.status === "error" && (
                  <div style={{ fontSize: "13.5px", color: C.seal }}>
                    แยกส่วนประกอบไม่สำเร็จ{" "}
                    <button onClick={() => loadBreakdown(previewWord)} style={{ background: "none", border: "none", color: C.indigo, textDecoration: "underline", cursor: "pointer", fontSize: "13.5px", padding: 0 }}>ลองใหม่</button>
                  </div>
                )}
                {activeBreakdown?.status === "done" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                    {activeBreakdown.chars.map((c, ci) => (
                      <div key={ci}>
                        <div style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
                          <div style={{ flexShrink: 0, width: "56px", textAlign: "center", background: "#F4F8F6", border: `1px solid ${C.cardEdge}`, borderRadius: "4px", padding: "8px 4px" }}>
                            <div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "24px" }}>{c.hanzi}</div>
                            <div style={{ fontSize: "11.5px", color: C.indigo, marginTop: "2px" }}>{c.pinyin}</div>
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: "13.5px", color: C.ink, marginBottom: "8px" }}>{c.meaning}</div>
                            {(c.radical || c.strokeCount || c.memoryTip) && (
                              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: "8px", marginBottom: "10px" }}>
                                {c.radical && <div style={{ background: "#F2F6F3", borderRadius: "12px", padding: "10px" }}><div style={{ fontSize: "10px", color: "#758780", fontWeight: 800 }}>部首 · รากอักษร</div><div style={{ fontSize: "18px", color: "#176B68", marginTop: "3px" }}>{c.radical.hanzi || "—"}</div><div style={{ fontSize: "11px", color: C.inkSoft }}>{c.radical.meaning || "ไม่ระบุ"}</div></div>}
                                {c.strokeCount && <div style={{ background: "#F2F6F3", borderRadius: "12px", padding: "10px" }}><div style={{ fontSize: "10px", color: "#758780", fontWeight: 800 }}>STROKE COUNT</div><div style={{ fontSize: "18px", color: "#176B68", marginTop: "3px" }}>{c.strokeCount} ขีด</div></div>}
                              </div>
                            )}
                            {c.memoryTip && <div style={{ background: "#FFF8ED", border: "1px solid #F1E6D2", borderRadius: "12px", padding: "11px 13px", marginBottom: "10px" }}><div style={{ fontSize: "10px", color: "#A87943", fontWeight: 800, marginBottom: "4px" }}>MEMORY TIP · เทคนิคช่วยจำ</div><div style={{ fontSize: "12.5px", color: "#675640", lineHeight: 1.7 }}>{c.memoryTip}</div></div>}
                            {Array.isArray(c.components) && c.components.length > 0 ? (
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                                {c.components.map((p, pi) => (
                                  <div key={pi} style={{ display: "flex", alignItems: "baseline", gap: "5px", background: "#F4F8F6", border: `1px solid ${C.cardEdge}`, borderRadius: "4px", padding: "4px 9px", fontSize: "12.5px" }}>
                                    <span style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "15px" }}>{p.hanzi}</span>
                                    <span style={{ color: C.gold }}>{p.pinyin}</span>
                                    <span style={{ color: C.inkSoft }}>· {p.meaning}</span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div style={{ fontSize: "12px", color: C.faint }}>เป็นอักษรพื้นฐาน แยกส่วนประกอบต่อไม่ได้อีกแล้ว</div>
                            )}
                          </div>
                        </div>
                        {Array.isArray(c.related) && c.related.length > 0 && (
                          <div style={{ marginTop: "10px", marginLeft: "70px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", color: C.faint, marginBottom: "6px" }}>
                              <Link2 size={11} />คำอื่นที่มีตัวนี้อยู่
                            </div>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                              {c.related.map((rw, ri) => (
                                <button
                                  key={ri}
                                  type="button"
                                  onClick={() => openPreview({ hanzi: rw.hanzi, pinyin: rw.pinyin || "", thai: rw.meaning || "" })}
                                  title={`เปิดข้อมูลคำว่า ${rw.hanzi}`}
                                  style={{ display: "flex", flexDirection: "column", alignItems: "center", background: previewWord?.hanzi === rw.hanzi ? "#F0E7D1" : "#F4F8F6", border: `1px solid ${C.cardEdge}`, borderRadius: "4px", padding: "6px 10px", minWidth: "60px", cursor: "pointer", fontFamily: "inherit" }}
                                >
                                  <span style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "15px" }}>{rw.hanzi}</span>
                                  <span style={{ fontSize: "10px", color: C.indigo }}>{rw.pinyin}</span>
                                  <span style={{ fontSize: "10px", color: C.inkSoft, textAlign: "center" }}>{rw.meaning}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    
                  </div>
                )}
                {activeBreakdown?.status === "done" && <WritingPractice hanzi={previewWord.hanzi} />}
                </div>
              </div>
              </div>
            )}

            {!words.length && !loading && (
              <div style={{ marginTop: "36px", textAlign: "center", color: C.faint, fontSize: "13.5px", padding: "28px 0", border: `1px dashed ${C.cardEdge}`, borderRadius: "4px" }}>
                พิมพ์ประโยคภาษาจีนด้านบนแล้วกด "แยกคำ" เพื่อเริ่มต้น
              </div>
            )}
          </div>
        )}

        {activeTab === "dashboard" && (
          <div className="juzi-progress-view" style={{ marginTop: "22px", display: "flex", flexDirection: "column", gap: "18px" }}>
            <section className="juzi-progress-hero">
              <div className="juzi-progress-hero-copy">
                <div className="juzi-progress-eyebrow">JUZI LEARNING NOTES · 学习记录</div>
                <h2>ดูสิว่าเราเก็บอะไรมาได้บ้าง</h2>
                <p>ค่อย ๆ สะสมความรู้ แล้วกลับมาดูว่าคุณเดินมาไกลแค่ไหน</p>
                <div className="juzi-progress-total">
                  <strong>{savedWords.length}</strong>
                  <span>คำศัพท์ในคลังของคุณ</span>
                </div>
                <div className="juzi-progress-milestone">
                  <div className="juzi-progress-milestone-label">
                    <span>เป้าหมายถัดไป · {nextMilestone.label}</span>
                    <strong>{savedWords.length >= 100 ? "ครบทุกหมุดหมายแล้ว" : `${savedWords.length} / ${nextMilestone.target} คำ`}</strong>
                  </div>
                  <div className="juzi-progress-track"><span style={{ width: `${milestoneProgress}%` }} /></div>
                  <small>{savedWords.length >= 100 ? "คุณสะสมคำศัพท์ครบ 100 คำแล้ว เยี่ยมมาก!" : nextMilestone.detail}</small>
                </div>
              </div>
              <div className="juzi-progress-orbit" aria-hidden="true">
                <div className="juzi-progress-orbit-ring" />
                <div className="juzi-progress-orbit-core">学</div>
                <span className="juzi-progress-orbit-dot dot-one">✦</span>
                <span className="juzi-progress-orbit-dot dot-two">中</span>
              </div>
            </section>

            <section className="juzi-progress-metrics">
              <article className="juzi-progress-metric metric-violet">
                <span className="juzi-progress-metric-icon"><BookMarked size={19} /></span>
                <strong>{savedWords.length}</strong><span>คำศัพท์ที่สะสม</span>
                <small>คลังคำศัพท์ส่วนตัว</small>
              </article>
              <article className="juzi-progress-metric metric-mint">
                <span className="juzi-progress-metric-icon"><Scroll size={19} /></span>
                <strong>{stats.totalSentences || 0}</strong><span>ประโยคที่แยกแล้ว</span>
                <small>ฝึกอ่านและทำความเข้าใจ</small>
              </article>
              <article className="juzi-progress-metric metric-peach">
                <span className="juzi-progress-metric-icon"><Target size={19} /></span>
                <strong>{dueWords.length}</strong><span>คำที่รอทบทวน</span>
                <small>{dueWords.length ? "ถึงเวลาทบทวนความจำ" : "ไม่มีคำค้างทบทวน"}</small>
              </article>
              <article className="juzi-progress-metric metric-blue">
                <span className="juzi-progress-metric-icon"><Sprout size={19} /></span>
                <strong>{currentStreak}</strong><span>วันเรียนต่อเนื่อง</span>
                <small>วันที่กลับมาเรียนติดกัน</small>
              </article>
            </section>

            <section className="juzi-progress-panel juzi-week-panel">
              <div className="juzi-progress-section-heading">
                <div><span className="juzi-progress-kicker">THIS WEEK</span><h3>สัปดาห์นี้คุณเรียนรู้อะไรไปบ้าง · 本周学习</h3><p>วันที่มีการฝึกฝนในช่วง 7 วันที่ผ่านมา</p></div>
                <div className="juzi-week-total"><strong>{weeklyActivity}</strong><span>/ 7 วัน</span></div>
              </div>
              <div className="juzi-week-days">
                {weekStrip.map((day) => (
                  <div key={day.key} className={`juzi-week-day ${day.active ? "is-active" : ""} ${day.today ? "is-today" : ""}`}>
                    <span>{day.label}</span>
                    <div>{day.active ? <Check size={17} /> : <span className="juzi-week-empty" />}</div>
                    <small>{day.today ? "วันนี้" : day.active ? "เรียนแล้ว" : "—"}</small>
                  </div>
                ))}
              </div>
              <div className="juzi-week-note">
                <span className="juzi-week-spark">✦</span>
                {weeklyActivity >= 5 ? "สัปดาห์นี้คุณกลับมาเรียนได้สม่ำเสมอมาก!" : weeklyActivity > 0 ? "ทุกวันที่ได้กลับมาเรียน ล้วนมีความหมาย" : "เริ่มต้นวันแรกของสัปดาห์ได้ด้วยการเรียนสั้น ๆ สักหนึ่งเรื่อง"}
              </div>
            </section>

            <section className="juzi-progress-panel juzi-journey-panel">
              <div className="juzi-progress-section-heading">
                <div><span className="juzi-progress-kicker">MILESTONES</span><h3>หมุดหมายของฉัน</h3><p>สะสมคำศัพท์ทีละขั้น แล้วปลดล็อกเป้าหมายถัดไป</p></div>
                <span className="juzi-milestone-count">{journeyMilestones.filter((m) => savedWords.length >= m.target).length} / {journeyMilestones.length} สำเร็จ</span>
              </div>
              <div className="juzi-milestone-road">
                {journeyMilestones.map((item, index) => {
                  const reached = savedWords.length >= item.target;
                  const current = !reached && item.target === nextMilestone.target;
                  return (
                    <div key={item.target} className={`juzi-milestone ${reached ? "is-reached" : ""} ${current ? "is-current" : ""}`}>
                      <div className="juzi-milestone-node">{reached ? <Check size={16} /> : <span>{index + 1}</span>}</div>
                      <div className="juzi-milestone-copy"><strong>{item.label}</strong><small>{reached ? "ผ่านแล้ว" : current ? "เป้าหมายถัดไป" : item.detail}</small></div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="juzi-progress-bottom">
              <div className="juzi-progress-panel juzi-review-panel">
                <div className="juzi-progress-section-heading">
                  <div><span className="juzi-progress-kicker">KEEP IT FRESH</span><h3>คำที่ควรกลับไปทบทวน</h3><p>คำศัพท์ที่ถึงเวลานำกลับมาฝึกอีกครั้ง</p></div>
                  <span className="juzi-review-count">{dueWords.length}</span>
                </div>
                {dueWords.length ? (
                  <>
                    <div className="juzi-review-words">{dueWords.slice(0, 8).map((word) => <span key={wordKey(word)}>{word.hanzi}</span>)}</div>
                    <button onClick={() => startFlashcards(true)} className="juzi-progress-action"><GraduationCap size={16} /> เริ่มทบทวน <ArrowRight size={15} /></button>
                  </>
                ) : <div className="juzi-progress-empty"><span>🌿</span><strong>ไม่มีคำค้างทบทวน</strong><small>คุณจัดการคลังคำศัพท์ได้ดีมาก</small></div>}
              </div>
              <div className="juzi-progress-panel juzi-sentence-panel">
                <span className="juzi-progress-kicker">A LITTLE MORE EACH DAY</span>
                <h3>ยังมีอะไรให้ค้นพบอีกนะ</h3>
                <p>ลองแยกประโยคใหม่เพื่อเพิ่มประสบการณ์อ่านภาษาจีนของคุณ</p>
                <div className="juzi-sentence-visual" aria-hidden="true"><span>我</span><span>喜</span><span>欢</span><span>学</span><span>习</span></div>
                <button onClick={() => setActiveTab("parse")} className="juzi-progress-action">ไปแกะประโยค <ArrowRight size={15} /></button>
              </div>
            </section>
          </div>
        )}

        {activeTab === "quiz" && (
          <div className="juzi-quiz-view" style={{ marginTop: "20px" }}>
            {savedWords.length < 4 ? (
              <div style={{ textAlign: "center", color: C.faint, fontSize: "13.5px", padding: "40px 0", border: `1px dashed ${C.cardEdge}`, borderRadius: "4px" }}>
                ต้องมีคำศัพท์บันทึกไว้อย่างน้อย 4 คำถึงจะเริ่มควิซได้ (ตอนนี้มี {savedWords.length} คำ)
              </div>
            ) : quizQuestions.length === 0 ? (
              <div style={cardBox({ padding: "20px" })}>
                <div style={{ fontSize: "15px", fontWeight: 800 }}>เลือกชุดคำศัพท์ที่จะฝึก</div>
                <p style={{ color: C.inkSoft, fontSize: "12px", lineHeight: 1.6, margin: "5px 0 14px" }}>ควิซจะใช้คำศัพท์ที่คุณบันทึกไว้เท่านั้น และให้ความสำคัญกับคำที่ถึงเวลาทบทวน</p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "10px" }}>
                  <button onClick={() => generateQuiz("due")} style={{ ...sealBtnFilled(), justifyContent: "center", padding: "13px", background: C.jade }}>
                    <HelpCircle size={16} /> ทบทวนคำที่ควรจำ ({dueWords.length})
                  </button>
                  <button onClick={() => generateQuiz("all")} style={{ ...sealBtnOutline(false), justifyContent: "center", padding: "13px" }}>
                    <BookMarked size={16} /> ฝึกคำศัพท์ทั้งหมด ({savedWords.length})
                  </button>
                </div>
                {dueWords.length < 4 && (
                  <div style={{ fontSize: "11px", color: C.inkSoft, marginTop: "10px" }}>มีคำถึงกำหนดไม่ถึง 4 คำ ระบบจะเติมคำอื่นจากคลังของคุณเพื่อให้เล่นควิซได้ครบ</div>
                )}
              </div>
            ) : quizIdx >= quizQuestions.length ? (
              <div style={cardBox({ padding: "30px", textAlign: "center" })}>
                <div style={{ fontSize: "15px", color: C.inkSoft, marginBottom: "6px" }}>คะแนนของคุณ</div>
                <div style={{ fontSize: "40px", fontWeight: 900, color: C.gold }}>{quizScore} / {quizQuestions.length}</div>
                <button onClick={generateQuiz} style={{ ...sealBtnFilled(), marginTop: "16px" }}>เล่นอีกครั้ง</button>
              </div>
            ) : (
              <div style={cardBox({ padding: "22px" })}>
                <div style={{ fontSize: "12px", color: C.inkSoft, marginBottom: "14px" }}>ข้อที่ {quizIdx + 1} / {quizQuestions.length} · คะแนน {quizScore}</div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                  <span style={{ fontSize: "10px", color: C.jade, fontWeight: 800, letterSpacing: ".04em" }}>FROM YOUR VOCABULARY</span>
                  <span style={{ fontSize: "10px", color: C.inkSoft }}>{dueWords.some((w) => wordKey(w) === wordKey(quizQuestions[quizIdx].word)) ? "คำที่ควรทบทวน" : "คำจากคลังของคุณ"}</span>
                </div>
                <div style={{ textAlign: "center", marginBottom: "20px" }}>
                  {quizQuestions[quizIdx].promptType === "hanzi" ? (
                    <>
                      <div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "44px", fontWeight: 700 }}>{quizQuestions[quizIdx].word.hanzi}</div>
                      <div style={{ fontSize: "13px", color: C.inkSoft, marginTop: "6px" }}>คำนี้แปลว่าอะไร?</div>
                    </>
                  ) : (
                    <>
                      <div style={{ fontSize: "20px", fontWeight: 600 }}>{quizQuestions[quizIdx].word.thai}</div>
                      <div style={{ fontSize: "13px", color: C.inkSoft, marginTop: "6px" }}>คำนี้เขียนว่าอะไร?</div>
                    </>
                  )}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  {quizQuestions[quizIdx].options.map((opt, i) => {
                    const sel = quizSelected !== null;
                    const isCorrect = i === quizQuestions[quizIdx].correctIndex;
                    const isPicked = i === quizSelected;
                    let bg = C.card, border = C.cardEdge, color = C.ink;
                    if (sel && isCorrect) { bg = "#DCEFE8"; border = C.jade; }
                    else if (sel && isPicked && !isCorrect) { bg = "#F3DAD6"; border = C.seal; }
                    return (
                      <button key={i} className="cj-opt" onClick={() => answerQuiz(i)} disabled={sel} style={{
                        background: bg, border: `1.5px solid ${border}`, borderRadius: "4px", padding: "14px 10px",
                        cursor: sel ? "default" : "pointer", textAlign: "center", color,
                      }}>
                        {quizQuestions[quizIdx].promptType === "hanzi" ? (
                          <span style={{ fontSize: "14px" }}>{opt.thai}</span>
                        ) : (
                          <span style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "22px" }}>{opt.hanzi}</span>
                        )}
                        {sel && isCorrect && <Check size={14} style={{ marginLeft: "6px", color: C.jade }} />}
                        {sel && isPicked && !isCorrect && <XCircle size={14} style={{ marginLeft: "6px", color: C.seal }} />}
                      </button>
                    );
                  })}
                </div>
                {quizSelected !== null && (
                  <>
                  <div style={{ background: "#EAF2EF", borderRadius: "8px", padding: "12px", marginTop: "14px", textAlign: "left" }}>
                    <div style={{ fontSize: "12px", fontWeight: 800, color: quizSelected === quizQuestions[quizIdx].correctIndex ? C.jade : C.seal }}>
                      {quizSelected === quizQuestions[quizIdx].correctIndex ? "ถูกต้องเลย! จำคำนี้ได้แล้ว" : "คำตอบที่ถูกต้องคือ"}
                    </div>
                    <div style={{ display: "flex", alignItems: "baseline", gap: "9px", flexWrap: "wrap", marginTop: "5px" }}>
                      <span style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "23px", color: C.seal }}>{quizQuestions[quizIdx].word.hanzi}</span>
                      <span style={{ color: C.indigo, fontSize: "12px" }}>{quizQuestions[quizIdx].word.pinyin}</span>
                      <span style={{ color: C.inkSoft, fontSize: "12px" }}>{quizQuestions[quizIdx].word.thai}</span>
                    </div>
                  </div>
                  <div style={{ textAlign: "center", marginTop: "18px" }}>
                    <button onClick={nextQuiz} style={sealBtnFilled()}>
                      {quizIdx + 1 >= quizQuestions.length ? "ดูผลคะแนน" : "ข้อถัดไป"} <ArrowRight size={14} />
                    </button>
                  </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}


      </div>

      {flashOpen && flashWord ? (
        <div onClick={closeFlash} style={{ position: "fixed", inset: 0, background: "rgba(33,28,22,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: "20px" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: C.parchment, borderRadius: "8px", padding: "20px", maxWidth: "420px", width: "100%" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <div style={{ fontSize: "12px", color: C.inkSoft }}>การ์ดที่ {flashIdx + 1} / {flashOrder.length}</div>
              <button onClick={closeFlash} style={sealBtnOutline(false, { padding: "6px 10px", fontSize: "12px" })}>ปิด</button>
            </div>
            <div onClick={flipFlash} role="button" tabIndex={0}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flipFlash(); } }}
              style={{ minHeight: "300px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", background: "#F4F8F6", border: `1px solid ${C.cardEdge}`, borderRadius: "8px", padding: "24px", cursor: "pointer", userSelect: "none" }}>
              <div style={{ fontSize: "11px", color: C.inkSoft, marginBottom: "12px" }}>แตะการ์ดเพื่อ{flashFlipped ? "ซ่อนคำตอบ" : "ดูคำตอบ"}</div>
              <div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "64px", fontWeight: 700 }}>{flashWord.hanzi}</div>
              <button
                onClick={(e) => { e.stopPropagation(); speakChinese(flashWord.hanzi); }}
                style={sealBtnOutline(false, { marginTop: "12px", padding: "7px 12px", fontSize: "12px" })}
                aria-label="ฟังการออกเสียงคำศัพท์"
              >
                🔊 ฟังคำศัพท์
              </button>
              {flashFlipped ? (
                <div style={{ marginTop: "18px" }}>
                  <ToneMark tone={flashWord.tone} />
                  <div style={{ fontSize: "20px", color: C.indigo }}>{flashWord.pinyin}</div>
                  <div style={{ fontSize: "17px", color: C.inkSoft, marginTop: "5px" }}>{flashWord.thai}</div>
                  {flashWord.example?.hanzi && (
                    <button
                      onClick={(e) => { e.stopPropagation(); speakChinese(flashWord.example.hanzi); }}
                      style={sealBtnOutline(false, { marginTop: "10px", padding: "6px 10px", fontSize: "12px" })}
                    >
                      🔊 ฟังประโยคตัวอย่าง
                    </button>
                  )}
                </div>
              ) : <div style={{ marginTop: "18px", color: C.faint, fontSize: "13px" }}>นึกคำแปลในใจก่อน แล้วแตะเพื่อเฉลย</div>}
            </div>
            <div style={{ display: "flex", gap: "8px", marginTop: "14px" }}>
              <button onClick={prevCard} style={sealBtnOutline(false, { flex: 1, justifyContent: "center" })}>ก่อนหน้า</button>
              {!flashFlipped ? (
                <button onClick={flipFlash} style={sealBtnFilled({ flex: 1, justifyContent: "center" })}>เปิดคำตอบ</button>
              ) : (
                <>
                  <button onClick={rateFlashForgotten} style={{ ...sealBtnOutline(false), flex: 1, justifyContent: "center", borderColor: C.seal, color: C.seal }}>ยังจำไม่ได้</button>
                  <button onClick={rateFlashRemembered} style={{ ...sealBtnFilled(), flex: 1, justifyContent: "center", background: C.jade }}>จำได้</button>
                </>
              )}
              <button onClick={nextCard} style={sealBtnOutline(false, { flex: 1, justifyContent: "center" })}>ถัดไป</button>
            </div>
          </div>
        </div>
      ) : null}  </div>
  );
}


function WritingPractice({ hanzi }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const [hasInk, setHasInk] = useState(false);
  function point(e) {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * (canvasRef.current.width / rect.width), y: (e.clientY - rect.top) * (canvasRef.current.height / rect.height) };
  }
  function start(e) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const ctx = canvasRef.current.getContext("2d");
    const p = point(e); drawing.current = true; setHasInk(true);
    ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineCap="round"; ctx.lineJoin="round"; ctx.lineWidth=8; ctx.strokeStyle="#176B68";
  }
  function move(e) { if (!drawing.current) return; const p=point(e); const ctx=canvasRef.current.getContext("2d"); ctx.lineTo(p.x,p.y); ctx.stroke(); }
  function stop() { drawing.current=false; }
  function clear() { const c=canvasRef.current; c.getContext("2d").clearRect(0,0,c.width,c.height); setHasInk(false); }
  return (
    <section style={{ marginTop: "28px", padding: "22px", borderRadius: "22px", background: "linear-gradient(135deg,#F4F7F3,#EEF4F0)", border: "1px solid #DCE8E1" }}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}>
        <div><div style={{fontSize:11,fontWeight:800,letterSpacing:".12em",color:"#438A73"}}>WRITE TO REMEMBER</div><h3 style={{margin:"5px 0 0",fontSize:19,color:"#202C2B"}}>ลองคัดคำนี้ด้วยตัวเอง</h3><p style={{margin:"4px 0 0",fontSize:12,color:"#687A74"}}>ฝึกเขียนตามรูปตัวอักษร แล้วนึกความหมายไปพร้อมกัน</p></div>
        <button type="button" onClick={clear} style={{border:"1px solid #D6E2DB",background:"#fff",borderRadius:12,padding:"8px 12px",fontSize:12,cursor:"pointer"}}>ล้างกระดาน</button>
      </div>
      <div style={{display:"flex",gap:14,flexWrap:"wrap",alignItems:"center",marginTop:16}}>
        <div style={{position:"relative",width:"100%",flex:"1 1 220px",maxWidth:280,aspectRatio:"1",borderRadius:18,overflow:"hidden",background:"#fff",border:"1px solid #D9E5DE"}}>
          <div style={{position:"absolute",inset:0,display:"grid",placeItems:"center",fontFamily:"'Noto Serif SC',serif",fontSize:180,color:"#E3EBE6",userSelect:"none",pointerEvents:"none"}}>{hanzi}</div>
          <svg viewBox="0 0 260 260" style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none"}}><path d="M130 0V260M0 130H260M0 0L260 260M260 0L0 260" stroke="#D8E4DD" strokeWidth="1" strokeDasharray="5 6" fill="none"/></svg>
          <canvas ref={canvasRef} width={520} height={520} style={{position:"absolute",inset:0,width:"100%",height:"100%",touchAction:"none",cursor:"crosshair"}} onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop}/>
        </div>
        <div style={{flex:"1 1 180px",minWidth:170}}><div style={{fontFamily:"'Noto Serif SC',serif",fontSize:42,color:"#176B68"}}>{hanzi}</div><div style={{fontSize:13,color:"#586966",lineHeight:1.8}}>มองตัวอักษรจาง ๆ เป็นแนวทาง แล้วลากนิ้วหรือเมาส์เขียนทับลงไป</div><div style={{marginTop:12,fontSize:12,fontWeight:700,color:hasInk?"#438A73":"#8A9992"}}>{hasInk?"เริ่มฝึกเขียนแล้ว ✓":"พื้นที่ฝึกเขียนพร้อมแล้ว"}</div><div style={{marginTop:8,fontSize:11,color:"#899891"}}>กระดานนี้ใช้ฝึกคัดด้วยมือ ยังไม่ใช่ระบบตรวจลำดับขีด</div></div>
      </div>
    </section>
  );
}

function BreakdownView({ chars }) {
  if (!Array.isArray(chars) || chars.length === 0) {
    return <div style={{ fontSize: "12px", color: C.faint }}>ยังไม่มีข้อมูลการแยกตัวอักษร</div>;
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "12px" }}>
      {chars.map((ch, i) => (
        <div key={`${ch.hanzi || "char"}-${i}`} style={{ background: "#F4F8F6", border: `1px solid ${C.cardEdge}`, borderRadius: "4px", padding: "12px" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: "9px", flexWrap: "wrap" }}>
            <span style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "28px", fontWeight: 700 }}>{ch.hanzi}</span>
            <span style={{ color: C.indigo, fontSize: "13px" }}>{ch.pinyin || "-"}</span>
            <span style={{ color: C.inkSoft, fontSize: "13px" }}>{ch.meaning || "-"}</span>
          </div>
          {Array.isArray(ch.components) && ch.components.length > 0 && (
            <div style={{ marginTop: "9px" }}>
              <div style={{ fontSize: "11px", color: C.inkSoft, marginBottom: "5px" }}>ส่วนประกอบ</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {ch.components.map((c, j) => (
                  <div key={`${c.hanzi || "component"}-${j}`} style={{ border: `1px solid ${C.cardEdge}`, borderRadius: "3px", padding: "5px 7px", fontSize: "12px" }}>
                    <span style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "17px" }}>{c.hanzi}</span>
                    <span style={{ color: C.indigo, marginLeft: "5px" }}>{c.pinyin || "-"}</span>
                    <span style={{ color: C.inkSoft, marginLeft: "5px" }}>{c.meaning || ""}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {Array.isArray(ch.related) && ch.related.length > 0 && (
            <div style={{ marginTop: "9px" }}>
              <div style={{ fontSize: "11px", color: C.inkSoft, marginBottom: "5px" }}>คำที่พบร่วมกัน</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {ch.related.map((r, j) => (
                  <div key={`${r.hanzi || "related"}-${j}`} style={{ border: `1px solid ${C.cardEdge}`, borderRadius: "3px", padding: "5px 8px" }}>
                    <span style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "15px" }}>{r.hanzi}</span>
                    <span style={{ color: C.indigo, fontSize: "11px", marginLeft: "5px" }}>{r.pinyin || ""}</span>
                    <span style={{ display: "block", color: C.inkSoft, fontSize: "11px", marginTop: "2px" }}>{r.meaning || ""}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function cardBox(extra = {}) {
  return { background: C.card, border: `1px solid ${C.cardEdge}`, borderRadius: "16px", boxShadow: "0 8px 28px rgba(31,65,57,.055)", padding: "20px", ...extra };
}
function sealBtnFilled(extra = {}) {
  return { display: "flex", alignItems: "center", gap: "7px", background: C.seal, color: "#FFFFFF", border: "none", borderRadius: "12px", padding: "10px 16px", fontSize: "13px", fontWeight: 650, cursor: "pointer", boxShadow: "0 3px 8px rgba(23,107,104,.12)", ...extra };
}
function sealBtnOutline(active, extra = {}) {
  return { display: "flex", alignItems: "center", gap: "7px", background: active ? C.ink : C.card, color: active ? "#FFFFFF" : C.ink, border: `1px solid ${C.cardEdge}`, borderRadius: "12px", padding: "10px 15px", fontSize: "13.5px", fontWeight: 600, cursor: "pointer", ...extra };
}

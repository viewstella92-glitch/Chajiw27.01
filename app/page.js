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
  Sparkles,
  LayoutDashboard,
  Swords,
  Flame,
  PencilLine,
  HelpCircle,
  Check,
  XCircle,
  Scroll,
  Trophy,
  Target,
  Search,
  Cloud,
  CloudOff,
} from "lucide-react";
import { C, rankFor, PATTERN_TAGS } from "../lib/theme";
import { cloudEnabled, loadCloudData, saveCloudData } from "../lib/cloud";
import DailyTraining from "../components/DailyTraining";
import WeeklyBoss from "../components/WeeklyBoss";
import GrammarScroll, { PATTERN_LOG_KEY } from "../components/GrammarScroll";
import MnemonicStory from "../components/MnemonicStory";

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
    borderRadius: "4px",
    border: `1px solid ${active ? C.sealDeep : C.cardEdge}`,
    background: active ? C.seal : C.card,
    color: active ? "#F6EFD9" : C.inkSoft,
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
    borderRadius: "4px 4px 0 0",
    border: `1px solid ${C.cardEdge}`,
    borderBottom: active ? `1px solid ${C.card}` : `1px solid ${C.cardEdge}`,
    background: active ? C.card : "transparent",
    color: active ? C.ink : C.inkSoft,
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
    fontFamily: "'Noto Sans Thai', sans-serif",
    marginBottom: "-1px",
  };
}

export default function ParseIt() {
  const [activeTab, setActiveTab] = useState("parse");

  const [input, setInput] = useState("");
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

  const [practiceWord, setPracticeWord] = useState(null);
  const [practiceInput, setPracticeInput] = useState("");
  const [practiceLoading, setPracticeLoading] = useState(false);
  const [practiceResult, setPracticeResult] = useState(null);
  const [practiceError, setPracticeError] = useState("");
  const [selectedScenario, setSelectedScenario] = useState(null);
  const [practiceHint, setPracticeHint] = useState(0);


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
    setFlashOrder(order);
    setFlashIdx(0);
    setFlashFlipped(false);
    setFlashOpen(true);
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
        const cachedPatternLog = loadJSON(PATTERN_LOG_KEY, {});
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

      const patternLog = loadJSON(PATTERN_LOG_KEY, {});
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
    const cacheKey = "parseit-cache:breakdown:" + key;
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
    const key = wordKey(w);
    const isSame = previewWord && wordKey(previewWord) === key;
    if (isSame) {
      setPreviewWord(null);
      return;
    }
    setPreviewWord(w);
    if (!breakdowns[key]) loadBreakdown(w);
  }

  // ---- quiz ----
  function generateQuiz() {
    if (savedWords.length < 4) return;
    const qCount = Math.min(8, savedWords.length);
    const order = shuffleArray(savedWords.length).slice(0, qCount);
    const questions = order.map((idx) => {
      const correct = savedWords[idx];
      const others = savedWords.filter((_, i) => i !== idx);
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
    if (i === quizQuestions[quizIdx].correctIndex) setQuizScore((s) => s + 1);
  }
  function nextQuiz() {
    setQuizSelected(null);
    setQuizIdx((i) => i + 1);
  }

  // ---- practice ----
  function pickPracticeWord() {
    if (savedWords.length === 0) return;
    const w = savedWords[Math.floor(Math.random() * savedWords.length)];
    setPracticeWord(w);
    setPracticeInput("");
    setPracticeResult(null);
    setPracticeError("");
  }

  function toggleExpand(w) {
    const k = wordKey(w);
    setExpandedKey((cur) => (cur === k ? null : k));
  }

  function practiceThisWord(w) {
    setPracticeWord(w);
    setPracticeInput("");
    setPracticeResult(null);
    setPracticeError("");
    setShowSaved(false);
    setActiveTab("practice");
  }

  function nextDueText(w) {
    if (!w.lastReviewed) return "ครบกำหนดแล้ว";
    const n = Math.min(w.reviewCount || 0, REVIEW_INTERVALS.length - 1);
    const left = REVIEW_INTERVALS[n] - daysBetween(w.lastReviewed, todayStr());
    return left <= 0 ? "ครบกำหนดแล้ว" : `อีก ${left} วัน`;
  }
  async function submitPractice() {
    if (!selectedScenario || !practiceInput.trim()) return;
    setPracticeLoading(true);
    setPracticeError("");
    setPracticeResult(null);
    try {
      const res = await fetch("/api/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sentence: practiceInput.trim(), targetWord: selectedScenario.targetWord || "", scenarioTitle: selectedScenario.title, taskPrompt: selectedScenario.prompt, level: selectedScenario.level || "Beginner" }),
      });
      const parsed = await res.json();
      if (parsed.error) throw new Error(parsed.error);
      setPracticeResult(parsed);
    } catch (e) {
      setPracticeError("ตรวจไม่สำเร็จ: " + (e?.message || "เกิดข้อผิดพลาด"));
    } finally {
      setPracticeLoading(false);
    }
  }

  const rolesInSentence = Array.from(new Set(words.map((w) => w.role))).filter((r) => ROLE_COLORS[r]);
  const activeBreakdown = previewWord ? breakdowns[wordKey(previewWord)] : null;

  const { current: rank, next: nextRank } = rankFor(savedWords.length);
  const rankProgress = nextRank ? Math.min(1, (savedWords.length - rank.min) / (nextRank.min - rank.min)) : 1;
  const dueWords = savedWords.filter(isDue);
  const filteredSavedWords = savedWords.filter((w) => {
    const q = wordSearch.trim().toLowerCase();
    const textOk = !q || [w.hanzi, w.pinyin, w.thai].some((v) => String(v || "").toLowerCase().includes(q));
    const hskOk = hskFilter === "all" || String(w.hsk || "unknown") === hskFilter;
    return textOk && hskOk;
  });
  const todayDaily = dailyStats.date === todayStr() ? dailyStats : { date: todayStr(), sentences: 0, newWords: 0, reviews: 0 };
  const goalItems = [
    { key: "sentences", label: "วิเคราะห์ 1 ประโยค", value: todayDaily.sentences, target: dailyGoals.sentences, icon: Scroll },
    { key: "newWords", label: "เพิ่มคำศัพท์", value: todayDaily.newWords, target: dailyGoals.newWords, icon: BookMarked },
    { key: "reviews", label: "ทบทวนคำศัพท์", value: todayDaily.reviews, target: dailyGoals.reviews, icon: GraduationCap },
  ];
  const dailyComplete = goalItems.every((g) => g.value >= g.target);
  // streak: consecutive days up to today present in activity
  let streak = 0;
  {
    let d = new Date();
    if (!activity.includes(formatDateLocal(d))) d.setDate(d.getDate() - 1);
    for (;;) {
      const iso = formatDateLocal(d);
      if (activity.includes(iso)) {
        streak++;
        d.setDate(d.getDate() - 1);
      } else break;
    }
  }

  const achievements = [
    { id: "first", title: "ก้าวแรกในยุทธภพ", desc: "วิเคราะห์ประโยคแรก", icon: "⚔️", unlocked: stats.totalSentences >= 1 },
    { id: "words10", title: "ศิษย์ใหม่", desc: "สะสม 10 คำ", icon: "🗡️", unlocked: savedWords.length >= 10 },
    { id: "words50", title: "ผู้รู้ถ้อยคำ", desc: "สะสม 50 คำ", icon: "🏮", unlocked: savedWords.length >= 50 },
    { id: "words100", title: "คลังร้อยคำ", desc: "สะสม 100 คำ", icon: "👑", unlocked: savedWords.length >= 100 },
    { id: "streak7", title: "เจ็ดวันไม่ขาด", desc: "เรียนต่อเนื่อง 7 วัน", icon: "🔥", unlocked: streak >= 7 },
    { id: "sent100", title: "อ่านตำราร้อยบท", desc: "วิเคราะห์ 100 ประโยค", icon: "📜", unlocked: stats.totalSentences >= 100 },
    { id: "daily", title: "功成 · ภารกิจสำเร็จ", desc: "ทำเป้าหมายวันนี้ครบ", icon: "🏯", unlocked: dailyComplete },
  ];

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
    <div style={{ minHeight: "100vh", background: "radial-gradient(circle at 50% -10%, rgba(184,145,62,0.12), transparent 38%), linear-gradient(180deg, #F7F0DE 0%, #F2E9D1 100%)", fontFamily: "'Noto Sans Thai', 'Inter', sans-serif", color: C.ink }}>
      <style>{`
        body { background: ${C.parchment}; }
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
        .juzi-scenario-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .juzi-scenario-card { min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 7px; text-align: left; padding: 15px; border: 1px solid #DCCFAF; border-radius: 10px; background: rgba(255,252,243,.82); cursor: pointer; transition: transform .15s ease, box-shadow .15s ease; }
        .juzi-scenario-card:hover { transform: translateY(-2px); box-shadow: 0 5px 16px rgba(90,65,25,.08); }
        @media (max-width: 420px) { .juzi-scenario-grid { grid-template-columns: 1fr; } }
        .juzi-header { padding-bottom: 18px; border-bottom: 1px solid rgba(158,43,37,0.12); }
        .cj-textarea { transition: border-color .18s ease, box-shadow .18s ease; }
        .cj-textarea:focus { border-color: #C91F35 !important; box-shadow: 0 0 0 3px rgba(201,31,53,.10); }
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
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      <div className="juzi-shell" style={{ maxWidth: "980px", margin: "0 auto", padding: "clamp(16px, 3.5vw, 32px) clamp(12px, 3vw, 24px) 64px" }}>
        {/* Header */}
        <div className="juzi-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <img
              src="/juzi-logo.svg"
              alt="Juzi Chinese learning"
              width="58"
              height="58"
              style={{ width: "58px", height: "58px", borderRadius: "15px", flexShrink: 0, boxShadow: "0 4px 12px rgba(120,20,30,0.18)" }}
            />
            <div>
              <h1 style={{ fontFamily: "'Inter', 'Noto Sans Thai', sans-serif", fontSize: "27px", fontWeight: 800, letterSpacing: "-1px", margin: 0, color: C.seal }}>
                Juzi <span style={{ color: C.muted, fontWeight: 600, fontSize: "14px", letterSpacing: "0", fontFamily: "'Noto Sans Thai', sans-serif" }}>· เรียนภาษาจีนอย่างสนุก</span>
              </h1>
              <p style={{ margin: "4px 0 0", fontSize: "13.5px", color: C.inkSoft }}>
                เรียนรู้คำศัพท์ พินอิน และไวยากรณ์จีนไปด้วยกัน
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
                        style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px 8px 30px", border: "1px solid #D8C99F", borderRadius: 4, background: "#FBF6E8", color: C.ink }} />
                    </div>
                    <select value={hskFilter} onChange={(e) => setHskFilter(e.target.value)} style={{ border: "1px solid #D8C99F", borderRadius: 4, background: "#FBF6E8", color: C.ink, padding: "8px 10px" }}>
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
                          onClick={() => toggleExpand(w)}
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
                          <div onClick={(e) => e.stopPropagation()} style={{ margin: "0 0 12px", padding: "14px", background: "#FBF6E8", border: `1px solid ${C.cardEdge}`, borderRadius: "4px" }}>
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
                              <button onClick={() => practiceThisWord(w)} style={sealBtnOutline(false)}><PencilLine size={14} />ฝึกคำนี้</button>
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
        <div style={{ display: "flex", gap: "4px", marginTop: "26px", borderBottom: `1px solid ${C.cardEdge}`, flexWrap: "wrap" }}>
          <button onClick={() => setActiveTab("today")} style={tabStyle(activeTab === "today")}><Flame size={14} />วันนี้</button>
          <button onClick={() => setActiveTab("parse")} style={tabStyle(activeTab === "parse")}><Scroll size={14} />แยกคำ</button>
          <button onClick={() => setActiveTab("dashboard")} style={tabStyle(activeTab === "dashboard")}><LayoutDashboard size={14} />แดชบอร์ด</button>
          <button onClick={() => setActiveTab("jianghu")} style={tabStyle(activeTab === "jianghu")}><Trophy size={14} />ยุทธภพ</button>
          <button onClick={() => setActiveTab("quiz")} style={tabStyle(activeTab === "quiz")}><HelpCircle size={14} />ควิซ</button>
          <button onClick={() => setActiveTab("practice")} style={tabStyle(activeTab === "practice")}><PencilLine size={14} />ฝึกแต่งประโยค</button>
          <button onClick={() => setActiveTab("boss")} style={tabStyle(activeTab === "boss")}><Swords size={14} />บอสสัปดาห์</button>
          <button onClick={() => setActiveTab("scroll")} style={tabStyle(activeTab === "scroll")}><Scroll size={14} />คัมภีร์</button>
        </div>

        {activeTab === "today" && (
          <DailyTraining
            todayDaily={todayDaily}
            dailyGoals={dailyGoals}
            dailyComplete={dailyComplete}
            dueWords={dueWords}
            savedWords={savedWords}
            streak={streak}
            rank={rank}
            onReview={() => startFlashcards(true)}
            onLearn={() => { setActiveTab("parse"); setInput(""); }}
            onAnalyze={() => { setActiveTab("parse"); setInput(EXAMPLE_SENTENCE); }}
            onListening={() => { window.location.href = "/listening"; }}
          />
        )}

        {activeTab === "parse" && (
          <div style={{ marginTop: "20px" }}>
            <div style={cardBox()}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px", color: C.inkSoft, fontSize: "13px", fontWeight: 600 }}>
                <Type size={16} color={C.seal} /> พิมพ์ประโยคภาษาจีน
              </div>
              <textarea
                className="cj-textarea"
                value={input}
                onChange={(e) => setInput(e.target.value)}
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
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "14px", gap: "12px", flexWrap: "wrap" }}>
                <button onClick={() => setInput(EXAMPLE_SENTENCE)} style={{ background: "none", border: "none", color: C.inkSoft, fontSize: "13px", cursor: "pointer", padding: "4px 0", textDecoration: "underline" }}>
                    ลองตัวอย่าง: {EXAMPLE_SENTENCE}
                </button>
                <button onClick={() => segment(input)} disabled={loading || !input.trim()} style={{ display: "flex", alignItems: "center", gap: "8px", background: !input.trim() ? C.faint : C.indigo, color: "#F6EFD9", border: "none", borderRadius: "4px", padding: "10px 18px", fontSize: "14.5px", fontWeight: 600, cursor: !input.trim() || loading ? "default" : "pointer" }}>
                  {loading ? (<><Loader2 size={16} style={{ animation: "spin 0.9s linear infinite" }} />กำลังแยกคำ</>) : (<>แยกคำ <ArrowRight size={16} /></>)}
                </button>
              </div>
            </div>

            {error && <p style={{ color: C.seal, fontSize: "14px", marginTop: "12px" }}>{error}</p>}

            {translation && (
              <div style={{ marginTop: "22px", opacity: revealed ? 1 : 0, transition: "opacity 0.4s ease" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  <div style={{ fontSize: "17px", fontWeight: 500, paddingLeft: "14px", borderLeft: `3px solid ${C.seal}`, flex: 1 }}>{translation}</div>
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
              <div style={{ marginTop: "22px", display: "flex", flexWrap: "wrap", gap: "10px" }}>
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
                        <div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "26px", fontWeight: 700, color: isActive ? "#F6EFD9" : C.ink }}>{w.hanzi}</div>
                        <div style={{ display: "flex", justifyContent: "center", margin: "4px 0 2px" }}><ToneMark tone={w.tone} /></div>
                        <div style={{ fontSize: "15px", fontWeight: 500, color: isActive ? "#F6EFD9" : TONE_COLORS[w.tone] || TONE_COLORS[5] }}>{w.pinyin}</div>
                        <div style={{ fontSize: "13.5px", marginTop: "4px", color: isActive ? "#D9CBA0" : C.inkSoft }}>{w.thai}</div>
                        {w.pos && <div style={{ fontSize: "10.5px", marginTop: "5px", color: isActive ? C.faint : C.muted }}>{w.pos}</div>}
                        {w.role && <div style={{ fontSize: "10px", marginTop: "3px", fontWeight: 600, color: roleColor }}>{w.role}</div>}
                      </button>
                    </div>
                  );
                })}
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
              <div style={cardBox({ marginTop: "22px", padding: "18px 20px" })}>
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
                          <div style={{ flexShrink: 0, width: "56px", textAlign: "center", background: "#FBF6E8", border: `1px solid ${C.cardEdge}`, borderRadius: "4px", padding: "8px 4px" }}>
                            <div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "24px" }}>{c.hanzi}</div>
                            <div style={{ fontSize: "11.5px", color: C.indigo, marginTop: "2px" }}>{c.pinyin}</div>
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: "13.5px", color: C.ink, marginBottom: "6px" }}>{c.meaning}</div>
                            {Array.isArray(c.components) && c.components.length > 0 ? (
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                                {c.components.map((p, pi) => (
                                  <div key={pi} style={{ display: "flex", alignItems: "baseline", gap: "5px", background: "#FBF6E8", border: `1px solid ${C.cardEdge}`, borderRadius: "4px", padding: "4px 9px", fontSize: "12.5px" }}>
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
                                <div key={ri} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "#FBF6E8", border: `1px solid ${C.cardEdge}`, borderRadius: "4px", padding: "6px 10px", minWidth: "60px" }}>
                                  <span style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "15px" }}>{rw.hanzi}</span>
                                  <span style={{ fontSize: "10px", color: C.indigo }}>{rw.pinyin}</span>
                                  <span style={{ fontSize: "10px", color: C.inkSoft, textAlign: "center" }}>{rw.meaning}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    <MnemonicStory key={previewWord.hanzi} word={previewWord} chars={activeBreakdown.chars} />
                  </div>
                )}
              </div>
            )}

            {!words.length && !loading && (
              <div style={{ marginTop: "36px", textAlign: "center", color: C.faint, fontSize: "13.5px", padding: "28px 0", border: `1px dashed ${C.cardEdge}`, borderRadius: "4px" }}>
                พิมพ์หรือวาดประโยคภาษาจีนด้านบนแล้วกด "แยกคำ" เพื่อเริ่มต้น
              </div>
            )}
          </div>
        )}

        {activeTab === "jianghu" && (
          <div style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={cardBox({ padding: "20px", background: "linear-gradient(135deg, #FBF6E8, #F3E7C4)" })}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                <div><div style={{ fontFamily: "'Noto Serif Thai', serif", fontSize: "20px", fontWeight: 700 }}>每日修行 · เป้าหมายวันนี้</div><div style={{ fontSize: "12px", color: C.inkSoft, marginTop: "3px" }}>ภารกิจสั้น ๆ เพื่อรักษาวรยุทธ์ให้ต่อเนื่อง</div></div>
                <div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "24px", color: C.seal }}>{dailyComplete ? "功成" : "修行"}</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "18px" }}>
                {goalItems.map((g) => { const Icon = g.icon; const pct = Math.min(100, Math.round((g.value / Math.max(1, g.target)) * 100)); return <div key={g.key}><div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", marginBottom: "4px" }}><span style={{ display: "flex", alignItems: "center", gap: "6px" }}><Icon size={14}/>{g.label}</span><span>{Math.min(g.value,g.target)} / {g.target}</span></div><div style={{ height: 7, background: C.cardEdge, borderRadius: 4, overflow: "hidden" }}><div style={{ width: pct + "%", height: "100%", background: g.value >= g.target ? C.jade : C.indigo }} /></div></div>; })}
              </div>
              <div style={{ marginTop: "16px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button onClick={() => setDailyGoals((g) => ({ ...g, newWords: g.newWords === 5 ? 10 : 5 }))} style={sealBtnOutline(false)}><Target size={14}/>เป้าคำศัพท์ {dailyGoals.newWords}</button>
                <button onClick={() => setDailyGoals((g) => ({ ...g, reviews: g.reviews === 10 ? 20 : 10 }))} style={sealBtnOutline(false)}><GraduationCap size={14}/>เป้าทบทวน {dailyGoals.reviews}</button>
              </div>
            </div>
            <div style={cardBox({ padding: "20px" })}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}><Trophy size={17} color={C.gold}/><strong>เหรียญตราความสำเร็จ</strong><span style={{ fontSize: "11px", color: C.faint }}>ปลดล็อก {achievements.filter((a) => a.unlocked).length}/{achievements.length}</span></div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: "9px" }}>{achievements.map((a) => <div key={a.id} style={{ border: "1px solid " + (a.unlocked ? C.gold : C.cardEdge), background: a.unlocked ? "#FBF2D2" : C.card, borderRadius: 5, padding: "12px", opacity: a.unlocked ? 1 : 0.55 }}><div style={{ fontSize: "24px" }}>{a.icon}</div><div style={{ fontWeight: 700, fontSize: "12.5px", marginTop: 4 }}>{a.title}</div><div style={{ fontSize: "11px", color: C.inkSoft, marginTop: 2 }}>{a.desc}</div></div>)}</div>
            </div>
            <div style={cardBox({ padding: "20px" })}>
              <div style={{ fontSize: "13px", fontWeight: 700, marginBottom: "10px" }}>ขั้นภูมิยุทธภพ</div>
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}><div style={{ width: 58, height: 58, borderRadius: "50%", border: "2px solid " + C.gold, display: "grid", placeItems: "center", fontSize: "25px", background: "#F7EBCB" }}>⚔</div><div style={{ flex: 1 }}><div style={{ fontFamily: "'Noto Serif Thai', serif", fontSize: "18px", fontWeight: 700 }}>{rank.name}</div><div style={{ fontSize: "12px", color: C.inkSoft }}>{savedWords.length} คำ · {stats.totalSentences || 0} ประโยค · ต่อเนื่อง {streak} วัน</div><div style={{ marginTop: 7, height: 6, background: C.cardEdge, borderRadius: 4 }}><div style={{ width: (rankProgress * 100) + "%", height: "100%", background: C.seal, borderRadius: 4 }}/></div></div></div>
            </div>
          </div>
        )}

        {activeTab === "dashboard" && (
          <div style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "18px" }}>
            <div style={cardBox({ padding: "22px", display: "flex", alignItems: "center", gap: "20px", flexWrap: "wrap" })}>
              <div style={{
                width: "84px", height: "84px", borderRadius: "50%", background: rank.color, display: "flex",
                alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: `0 0 0 4px ${C.card}, 0 0 0 5px ${C.cardEdge}`,
              }}>
                <Swords size={34} color="#F6EFD9" />
              </div>
              <div style={{ flex: 1, minWidth: "200px" }}>
                <div style={{ fontSize: "12px", color: C.inkSoft }}>ขั้นภูมิปัจจุบัน</div>
                <div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "24px", fontWeight: 900, color: rank.color }}>{rank.name}</div>
                <div style={{ fontSize: "14px", color: C.ink, marginBottom: "8px" }}>{rank.th}</div>
                {nextRank && (
                  <>
                    <div style={{ height: "8px", background: C.cardEdge, borderRadius: "4px", overflow: "hidden" }}>
                      <div style={{ width: `${rankProgress * 100}%`, height: "100%", background: rank.color }} />
                    </div>
                    <div style={{ fontSize: "11px", color: C.muted, marginTop: "4px" }}>
                      {savedWords.length} / {nextRank.min} คำ สู่ขั้น {nextRank.name} {nextRank.th}
                    </div>
                  </>
                )}
                {!nextRank && <div style={{ fontSize: "11px", color: C.gold, fontWeight: 700 }}>ถึงขั้นสูงสุดแล้ว!</div>}
              </div>
            </div>

            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <div style={cardBox({ flex: 1, minWidth: "140px", padding: "16px", textAlign: "center" })}>
                <div style={{ fontSize: "26px", fontWeight: 700, color: C.indigo }}>{savedWords.length}</div>
                <div style={{ fontSize: "12px", color: C.inkSoft }}>คำศัพท์สะสม</div>
              </div>
              <div style={cardBox({ flex: 1, minWidth: "140px", padding: "16px", textAlign: "center" })}>
                <div style={{ fontSize: "26px", fontWeight: 700, color: C.jade }}>{stats.totalSentences || 0}</div>
                <div style={{ fontSize: "12px", color: C.inkSoft }}>ประโยคที่แยกแล้ว</div>
              </div>
              <div style={cardBox({ flex: 1, minWidth: "140px", padding: "16px", textAlign: "center" })}>
                <div style={{ fontSize: "26px", fontWeight: 700, color: C.seal, display: "flex", alignItems: "center", justifyContent: "center", gap: "5px" }}>
                  <Flame size={20} />{streak}
                </div>
                <div style={{ fontSize: "12px", color: C.inkSoft }}>วันต่อเนื่อง</div>
              </div>
            </div>

            <div style={cardBox({ padding: "18px" })}>
              <div style={{ fontSize: "13px", fontWeight: 600, marginBottom: "10px", color: C.ink }}>บันทึกการฝึกฝน (12 สัปดาห์ล่าสุด)</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(14, 1fr)", gap: "3px" }}>
                {heatDays.map((d) => (
                  <div key={d} title={d} style={{
                    aspectRatio: "1", borderRadius: "2px",
                    background: activity.includes(d) ? C.jade : C.cardEdge,
                    opacity: activity.includes(d) ? 1 : 0.4,
                  }} />
                ))}
              </div>
            </div>

            <div style={cardBox({ padding: "18px" })}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px", flexWrap: "wrap", gap: "8px" }}>
                <div style={{ fontSize: "13px", fontWeight: 600, color: C.ink }}>คำที่ครบกำหนดทบทวน ({dueWords.length})</div>
                {dueWords.length > 0 && (
                  <button onClick={() => startFlashcards(true)} style={sealBtnFilled()}>
                    <GraduationCap size={14} />ทบทวนเลย
                  </button>
                )}
              </div>
              {dueWords.length === 0 ? (
                <div style={{ fontSize: "12.5px", color: C.faint }}>ไม่มีคำที่ครบกำหนด เยี่ยมมาก!</div>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {dueWords.slice(0, 20).map((w, i) => (
                    <div key={i} style={{ background: "#FBF6E8", border: `1px solid ${C.cardEdge}`, borderRadius: "4px", padding: "5px 10px", fontSize: "12.5px", fontFamily: "'Noto Serif SC', serif" }}>{w.hanzi}</div>
                  ))}
                </div>
              )}
            </div>

            <div style={cardBox({ padding: "18px" })}>
              <div style={{ fontSize: "13px", fontWeight: 600, marginBottom: "12px", color: C.ink }}>สถิติรูปแบบไวยากรณ์ที่เจอบ่อย</div>
              {Object.keys(patternCounts).length === 0 ? (
                <div style={{ fontSize: "12.5px", color: C.faint }}>ยังไม่มีข้อมูล ลองแยกคำสักประโยคก่อน</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {Object.entries(patternCounts).sort((a, b) => b[1] - a[1]).map(([tag, count]) => {
                    const max = Math.max(...Object.values(patternCounts));
                    return (
                      <div key={tag}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: C.inkSoft, marginBottom: "2px" }}>
                          <span>{tag}</span><span>{count}</span>
                        </div>
                        <div style={{ height: "7px", background: C.cardEdge, borderRadius: "4px", overflow: "hidden" }}>
                          <div style={{ width: `${(count / max) * 100}%`, height: "100%", background: C.indigo }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "boss" && <WeeklyBoss savedWords={savedWords} />}
        {activeTab === "scroll" && <GrammarScroll />}

        {activeTab === "quiz" && (
          <div style={{ marginTop: "20px" }}>
            {savedWords.length < 4 ? (
              <div style={{ textAlign: "center", color: C.faint, fontSize: "13.5px", padding: "40px 0", border: `1px dashed ${C.cardEdge}`, borderRadius: "4px" }}>
                ต้องมีคำศัพท์บันทึกไว้อย่างน้อย 4 คำถึงจะเริ่มควิซได้ (ตอนนี้มี {savedWords.length} คำ)
              </div>
            ) : quizQuestions.length === 0 ? (
              <div style={{ textAlign: "center", padding: "30px 0" }}>
                <button onClick={generateQuiz} style={{ ...sealBtnFilled(), padding: "12px 24px", fontSize: "15px" }}>
                  <HelpCircle size={17} />เริ่มควิซจากคำที่บันทึกไว้
                </button>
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
                    if (sel && isCorrect) { bg = "#DCEAD9"; border = C.jade; }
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
                  <div style={{ textAlign: "center", marginTop: "18px" }}>
                    <button onClick={nextQuiz} style={sealBtnFilled()}>
                      {quizIdx + 1 >= quizQuestions.length ? "ดูผลคะแนน" : "ข้อถัดไป"} <ArrowRight size={14} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "practice" && (
          <div style={{ marginTop: "20px" }}>
            <div style={{ ...cardBox({ padding: "20px" }), marginBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                <div style={{ width: "38px", height: "38px", borderRadius: "12px", background: "#F5E8C9", display: "grid", placeItems: "center", color: C.gold }}><Sparkles size={20} /></div>
                <div><div style={{ fontWeight: 800, fontSize: "17px" }}>AI Sentence Coach</div><div style={{ fontSize: "12px", color: C.inkSoft }}>ฝึกคิดและแต่งประโยคภาษาจีนทีละขั้น</div></div>
                <span style={{ marginLeft: "auto", fontSize: "10px", fontWeight: 800, letterSpacing: ".06em", color: C.gold, border: `1px solid ${C.gold}`, borderRadius: "20px", padding: "4px 9px" }}>PREMIUM</span>
              </div>
              <p style={{ fontSize: "13px", color: C.inkSoft, lineHeight: 1.65, margin: "10px 0 0" }}>ไม่รู้จะเริ่มเขียนอะไร? เลือกสถานการณ์ แล้วทำตามคำแนะนำได้เลย ไม่จำเป็นต้องมีพื้นฐานมาก่อน</p>
            </div>
            {!selectedScenario ? (
              <>
                <div style={{ fontSize: "14px", fontWeight: 700, margin: "18px 2px 10px" }}>เลือกสถานการณ์ที่อยากฝึก</div>
                <div className="juzi-scenario-grid">
                  {[
                    { id: "intro", icon: "👋", title: "แนะนำตัวเอง", level: "Beginner", prompt: "ลองแนะนำชื่อของตัวเองเป็นภาษาจีน 1 ประโยค", targetWord: "叫", vocab: [["我", "ฉัน"], ["叫", "ชื่อว่า"], ["名字", "ชื่อ"]], structure: "我叫 + ชื่อ", example: "我叫安娜。", exampleMeaning: "ฉันชื่อแอนนา" },
                    { id: "food", icon: "🍜", title: "สั่งอาหาร", level: "Beginner", prompt: "คุณอยู่ในร้านอาหารและต้องการสั่งบะหมี่ 1 ชาม ลองเขียนสิ่งที่คุณจะพูด", targetWord: "要", vocab: [["我", "ฉัน"], ["要", "ต้องการ"], ["一碗", "หนึ่งชาม"], ["面条", "บะหมี่"]], structure: "我想要 + สิ่งที่ต้องการ", example: "我想要一碗面条。", exampleMeaning: "ฉันต้องการบะหมี่หนึ่งชาม" },
                    { id: "hobby", icon: "🎧", title: "งานอดิเรก", level: "Beginner", prompt: "ลองเขียนว่าคุณชอบทำกิจกรรมอะไรในเวลาว่าง", targetWord: "喜欢", vocab: [["我", "ฉัน"], ["喜欢", "ชอบ"], ["听音乐", "ฟังเพลง"], ["看书", "อ่านหนังสือ"]], structure: "我喜欢 + กิจกรรม", example: "我喜欢听音乐。", exampleMeaning: "ฉันชอบฟังเพลง" },
                    { id: "daily", icon: "🌅", title: "กิจวัตรประจำวัน", level: "Beginner", prompt: "ลองเขียน 1 ประโยคว่าคุณทำอะไรในตอนเช้า", targetWord: "早上", vocab: [["早上", "ตอนเช้า"], ["我", "ฉัน"], ["吃", "กิน"], ["上班", "ไปทำงาน"]], structure: "早上 + ฉัน + กริยา + กรรม", example: "早上我去上班。", exampleMeaning: "ตอนเช้าฉันไปทำงาน" },
                  ].map((item) => <button key={item.id} onClick={() => { setSelectedScenario(item); setPracticeInput(""); setPracticeResult(null); setPracticeError(""); setPracticeHint(0); }} className="juzi-scenario-card">
                    <span style={{ fontSize: "25px" }}>{item.icon}</span><span style={{ fontWeight: 750, fontSize: "14px", color: C.ink }}>{item.title}</span><span style={{ fontSize: "11px", color: C.inkSoft }}>{item.level} · 1 ประโยค</span><span style={{ marginTop: "5px", color: C.seal, fontSize: "12px", display: "flex", alignItems: "center", gap: "4px" }}>เริ่มฝึก <ArrowRight size={13} /></span>
                  </button>)}
                </div>
                <div style={{ ...cardBox({ padding: "15px" }), marginTop: "14px", fontSize: "12px", color: C.inkSoft, lineHeight: 1.6 }}><strong style={{ color: C.ink }}>เคล็ดลับ:</strong> เริ่มจากประโยคสั้น ๆ ก่อนก็ได้ AI จะช่วยตรวจและอธิบายให้ ไม่จำเป็นต้องเขียนให้สมบูรณ์ตั้งแต่ครั้งแรก</div>
              </>
            ) : (
              <div style={cardBox({ padding: "18px" })}>
                <button onClick={() => { setSelectedScenario(null); setPracticeInput(""); setPracticeResult(null); setPracticeError(""); }} style={{ border: 0, background: "transparent", color: C.indigo, padding: "4px 0 12px", cursor: "pointer", fontSize: "12px", display: "flex", alignItems: "center", gap: "5px" }}><ChevronLeft size={15} /> เปลี่ยนสถานการณ์</button>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}><span style={{ fontSize: "28px" }}>{selectedScenario.icon}</span><div><div style={{ fontSize: "16px", fontWeight: 800 }}>{selectedScenario.title}</div><div style={{ fontSize: "11px", color: C.inkSoft }}>{selectedScenario.level} · ฝึกแต่ง 1 ประโยค</div></div></div>
                <div style={{ background: "#FBF6E8", border: `1px solid ${C.cardEdge}`, borderRadius: "8px", padding: "14px", marginBottom: "14px" }}><div style={{ fontSize: "11px", color: C.gold, fontWeight: 800, marginBottom: "6px" }}>YOUR MISSION</div><div style={{ fontSize: "14px", lineHeight: 1.7 }}>{selectedScenario.prompt}</div></div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "12px" }}>
                  <button onClick={() => setPracticeHint(v => Math.max(v, 1))} style={{ border: `1px solid ${C.cardEdge}`, borderRadius: "20px", background: practiceHint >= 1 ? "#F5E8C9" : "transparent", padding: "7px 11px", fontSize: "11px", color: C.ink, cursor: "pointer" }}>💡 คำศัพท์ช่วย</button>
                  <button onClick={() => setPracticeHint(v => Math.max(v, 2))} style={{ border: `1px solid ${C.cardEdge}`, borderRadius: "20px", background: practiceHint >= 2 ? "#F5E8C9" : "transparent", padding: "7px 11px", fontSize: "11px", color: C.ink, cursor: "pointer" }}>🧩 โครงสร้างประโยค</button>
                  <button onClick={() => setPracticeHint(v => Math.max(v, 3))} style={{ border: `1px solid ${C.cardEdge}`, borderRadius: "20px", background: practiceHint >= 3 ? "#F5E8C9" : "transparent", padding: "7px 11px", fontSize: "11px", color: C.ink, cursor: "pointer" }}>👀 ดูตัวอย่าง</button>
                </div>
                {practiceHint >= 1 && <div style={{ padding: "12px", background: "#F7F0DE", borderRadius: "7px", marginBottom: "10px" }}><div style={{ fontSize: "11px", color: C.inkSoft, fontWeight: 700, marginBottom: "7px" }}>คำศัพท์ที่อาจใช้</div><div style={{ display: "flex", flexWrap: "wrap", gap: "7px" }}>{selectedScenario.vocab.map(([word, meaning]) => <span key={word} style={{ background: "#FFFCF3", border: `1px solid ${C.cardEdge}`, borderRadius: "6px", padding: "5px 8px", fontSize: "12px" }}><b style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "15px" }}>{word}</b> <span style={{ color: C.inkSoft }}>{meaning}</span></span>)}</div></div>}
                {practiceHint >= 2 && <div style={{ padding: "12px", background: "#F7F0DE", borderRadius: "7px", marginBottom: "10px" }}><div style={{ fontSize: "11px", color: C.inkSoft, fontWeight: 700, marginBottom: "5px" }}>โครงสร้างประโยค</div><div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "17px", color: C.indigo }}>{selectedScenario.structure}</div></div>}
                {practiceHint >= 3 && <div style={{ padding: "12px", background: "#F7F0DE", borderRadius: "7px", marginBottom: "10px" }}><div style={{ fontSize: "11px", color: C.inkSoft, fontWeight: 700, marginBottom: "5px" }}>ตัวอย่าง (ลองแต่งเองก่อนเปิดดูนะ)</div><div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "18px" }}>{selectedScenario.example}</div><div style={{ fontSize: "12px", color: C.inkSoft, marginTop: "3px" }}>{selectedScenario.exampleMeaning}</div></div>}
                <label htmlFor="juzi-sentence-input" style={{ display: "block", fontSize: "12px", fontWeight: 750, margin: "16px 0 7px" }}>ประโยคภาษาจีนของคุณ</label>
                <textarea id="juzi-sentence-input" lang="zh" inputMode="text" autoCapitalize="off" spellCheck={false} value={practiceInput} onChange={e => setPracticeInput(e.target.value)} placeholder="ลองพิมพ์ภาษาจีนที่นี่…" rows={3} style={{ width: "100%", border: `1px solid ${C.cardEdge}`, borderRadius: "8px", padding: "12px", outline: "none", resize: "vertical", minHeight: "86px", fontFamily: "'Noto Serif SC', serif", fontSize: "20px", background: "#FFFCF3", color: C.ink }} />
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap", marginTop: "10px" }}><span style={{ fontSize: "11px", color: C.inkSoft }}>ไม่แน่ใจ? ใช้คำใบ้ได้เลย</span><button onClick={submitPractice} disabled={practiceLoading || !practiceInput.trim()} style={{ ...sealBtnFilled(), opacity: practiceLoading || !practiceInput.trim() ? 0.5 : 1 }}>{practiceLoading ? <><Loader2 size={15} style={{ animation: "spin 0.9s linear infinite" }} />AI กำลังตรวจ</> : <>ตรวจประโยคด้วย AI <ArrowRight size={15} /></>}</button></div>
                {practiceError && <p style={{ color: C.seal, fontSize: "13px", marginTop: "10px" }}>{practiceError}</p>}
                {practiceResult && <div style={{ marginTop: "18px" }}><InkDivider /><div style={{ marginTop: "14px", display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}><span style={{ fontSize: "12px", fontWeight: 800, padding: "4px 10px", borderRadius: "20px", background: practiceResult.verdict === "ดีมาก" ? "#DCEAD9" : practiceResult.verdict === "ใช้ได้" ? "#F3E8C9" : "#F3DAD6", color: practiceResult.verdict === "ดีมาก" ? C.jade : practiceResult.verdict === "ใช้ได้" ? C.gold : C.seal }}>{practiceResult.verdict || "ผลการตรวจ"}</span><span style={{ fontSize: "11px", color: C.inkSoft }}>ผลตรวจจาก AI · ใช้เป็นคำแนะนำในการเรียน</span></div><div style={{ fontSize: "13.5px", color: C.ink, marginTop: "10px", lineHeight: 1.7 }}>{practiceResult.feedback}</div>{practiceResult.corrected && <div style={{ marginTop: "14px", background: "#FBF6E8", border: `1px solid ${C.cardEdge}`, borderRadius: "8px", padding: "14px" }}><div style={{ fontSize: "11px", color: C.inkSoft, marginBottom: "6px" }}>ประโยคที่แนะนำ</div><div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "20px" }}>{practiceResult.corrected}</div><div style={{ fontSize: "13px", color: C.indigo, marginTop: "4px" }}>{practiceResult.correctedPinyin}</div><div style={{ fontSize: "13px", color: C.inkSoft, marginTop: "2px" }}>{practiceResult.correctedMeaning}</div></div>}{practiceResult.explanation && <div style={{ marginTop: "10px", fontSize: "13px", lineHeight: 1.65 }}><b>อธิบายเพิ่มเติม:</b> {practiceResult.explanation}</div>}{practiceResult.naturalAlternative && <div style={{ marginTop: "10px", fontSize: "13px", lineHeight: 1.65 }}><b>พูดให้เป็นธรรมชาติขึ้น:</b> {practiceResult.naturalAlternative}</div>}<button onClick={() => { setPracticeInput(""); setPracticeResult(null); setPracticeError(""); setPracticeHint(0); }} style={{ marginTop: "15px", border: `1px solid ${C.cardEdge}`, background: "transparent", borderRadius: "7px", padding: "9px 12px", color: C.ink, fontSize: "12px", cursor: "pointer" }}>ลองแต่งอีกครั้ง</button></div>}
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
              style={{ minHeight: "300px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", background: "#FBF6E8", border: `1px solid ${C.cardEdge}`, borderRadius: "8px", padding: "24px", cursor: "pointer", userSelect: "none" }}>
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


function BreakdownView({ chars }) {
  if (!Array.isArray(chars) || chars.length === 0) {
    return <div style={{ fontSize: "12px", color: C.faint }}>ยังไม่มีข้อมูลการแยกตัวอักษร</div>;
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "12px" }}>
      {chars.map((ch, i) => (
        <div key={`${ch.hanzi || "char"}-${i}`} style={{ background: "#FBF6E8", border: `1px solid ${C.cardEdge}`, borderRadius: "4px", padding: "12px" }}>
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
  return { background: C.card, border: `1px solid ${C.cardEdge}`, borderRadius: "4px", boxShadow: `0 1px 0 ${C.cardEdge}`, padding: "16px", ...extra };
}
function sealBtnFilled(extra = {}) {
  return { display: "flex", alignItems: "center", gap: "7px", background: C.seal, color: "#F6EFD9", border: "none", borderRadius: "4px", padding: "9px 14px", fontSize: "13px", fontWeight: 600, cursor: "pointer", ...extra };
}
function sealBtnOutline(active, extra = {}) {
  return { display: "flex", alignItems: "center", gap: "7px", background: active ? C.ink : C.card, color: active ? "#F6EFD9" : C.ink, border: `1px solid ${C.cardEdge}`, borderRadius: "4px", padding: "9px 14px", fontSize: "13.5px", fontWeight: 600, cursor: "pointer", ...extra };
}

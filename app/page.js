"use client";
import { aiFetch } from "../lib/ai-client";
import AccountCard from "../components/AccountCard";
import CharacterCard from "../components/CharacterCard";

import React, { useState, useEffect, useRef } from "react";
import JuziMascot from "../components/JuziMascot";
import ReportIssue, { AiBadge } from "../components/ReportIssue";
import PinyinPicker from "../components/PinyinPicker";
import ListeningPage from "./listening/page";
import Onboarding from "../components/Onboarding";
import { sentenceForDay, GOALS } from "../lib/sentences";
import SpeechNotice from "../components/SpeechNotice";
import { speakChinese, speechInfo } from "../lib/speech";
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
  User,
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

const JZ_ROLE_COLORS = {
  "ประธาน": "#F2788F",
  "กริยาหลัก": "#6A8FE0",
  "กริยาช่วย": "#9B83D9",
  "กรรม": "#7DB86A",
  "ส่วนขยาย": "#E9A65A",
  "ขยายเวลา/สถานที่": "#4FB3B0",
  "คำเชื่อม": "#C98BB9",
  "อนุภาค": "#B5A79A",
  "อื่นๆ": "#C9BBB3",
};

function TabIcon({ name, active }) {
  const fill = active ? "currentColor" : "none";
  const common = { width: 23, height: 23, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  if (name === "home") return <svg {...common}><path d="M3.5 10.5 12 3.8l8.5 6.7V20a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1z" fill={fill} /></svg>;
  if (name === "vocab") return <svg {...common}><rect x="4.5" y="3.5" width="15" height="17" rx="2.5" fill={fill} /><path d="M8.5 8h7M8.5 12h7M8.5 16h4" stroke={active ? "#fff" : "currentColor"} /></svg>;
  if (name === "quiz") return <svg {...common}><path d="M7 7.5h10a4.5 4.5 0 0 1 4.3 5.8l-1.2 4a2.4 2.4 0 0 1-4.1.9L14 16h-4l-2 2.2a2.4 2.4 0 0 1-4.1-.9l-1.2-4A4.5 4.5 0 0 1 7 7.5z" fill={fill} /><path d="M8 10.5v3M6.5 12h3" stroke={active ? "#fff" : "currentColor"} /><circle cx="15.5" cy="11" r=".6" fill={active ? "#fff" : "currentColor"} stroke="none" /><circle cx="17" cy="13" r=".6" fill={active ? "#fff" : "currentColor"} stroke="none" /></svg>;
  return <svg {...common}><circle cx="12" cy="8" r="4" fill={fill} /><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6" fill={fill} /></svg>;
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
  const [showPinyinHelp, setShowPinyinHelp] = useState(false);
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
  const [vocabFilter, setVocabFilter] = useState("all");
  const [practiceMode, setPracticeMode] = useState("flash");
  const [celebrate, setCelebrate] = useState(false);
  const [flashDone, setFlashDone] = useState(false);
  const [goal, setGoal] = useState("daily");
  const [showOnboard, setShowOnboard] = useState(false);
  const [missionReviews, setMissionReviews] = useState(5);
  const [speechFactor, setSpeechFactor] = useState(1);
  const [voiceInfo, setVoiceInfo] = useState(null);
  const [session, setSession] = useState({ remembered: 0, forgotten: [] });
  const sheetOpenRef = useRef(false);
  const [shareState, setShareState] = useState("");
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
    try {
      setGoal(localStorage.getItem("parseit:goal") || "daily");
      setMissionReviews(Number(localStorage.getItem("parseit:mission-reviews")) || 5);
      setSpeechFactor(Number(localStorage.getItem("parseit:speech-rate-factor")) || 1);
      if (!localStorage.getItem("parseit:onboarded") && loadJSON(STORAGE_KEY, []).length === 0) setShowOnboard(true);
    } catch {}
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

  // Review session inside the app: due words (or all words) in a shuffled deck.
  function startFlashcards(dueOnly, onlyIndexes) {
    let pool = onlyIndexes && onlyIndexes.length ? onlyIndexes : savedWords.map((w, i) => (dueOnly ? (isDue(w) ? i : -1) : i)).filter((i) => i >= 0);
    if (!pool.length) pool = savedWords.map((_, i) => i);
    if (!pool.length) return;
    const order = shuffleArray(pool.length).map((i) => pool[i]);
    setFlashOrder(order);
    setFlashIdx(0);
    setFlashFlipped(false);
    setFlashDone(false);
    setSession({ remembered: 0, forgotten: [] });
    setPracticeMode("flash");
    setActiveTab("quiz");
    setShowSaved(false);
  }

  function shuffleFlash() {
    setFlashOrder(shuffleArray(savedWords.length));
    setFlashIdx(0);
    setFlashFlipped(false);
    setFlashDone(false);
    setSession({ remembered: 0, forgotten: [] });
  }
  function advanceFlash() {
    setFlashFlipped(false);
    if (flashIdx >= flashOrder.length - 1) setFlashDone(true);
    else setFlashIdx((i) => i + 1);
  }
  function nextCard() {
    setFlashFlipped(false);
    setFlashIdx((i) => Math.min(i + 1, Math.max(0, flashOrder.length - 1)));
  }
  function prevCard() {
    setFlashFlipped(false);
    setFlashIdx((i) => Math.max(0, i - 1));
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
    setSession((s) => ({ ...s, remembered: s.remembered + 1 }));
    advanceFlash();
  }
  function rateFlashForgotten() {
    if (!flashWord) return;
    const next = savedWords.map((s) =>
      wordKey(s) === wordKey(flashWord)
        ? { ...s, reviewCount: 0, lastReviewed: todayStr(), updatedAt: nowIso() }
        : s
    );
    persistSaved(next);
    bumpDaily("reviews");
    setSession((s) => ({ ...s, forgotten: [...s.forgotten, flashOrder[flashIdx]] }));
    advanceFlash();
  }
  const flashWord = flashOrder.length > 0 ? savedWords[flashOrder[flashIdx]] || null : null;
  // Back button: each tab is a history entry (#home, #vocab …); an open word sheet is one more.
  useEffect(() => {
    const TABS = ["home", "parse", "vocab", "quiz", "dashboard", "settings"];
    const fromHash = () => (location.hash || "").slice(1);
    const start = fromHash();
    if (TABS.includes(start)) { setActiveTab(start); setShowSaved(start === "vocab"); }
    const onPop = () => {
      if (sheetOpenRef.current) { sheetOpenRef.current = false; setPreviewWord(null); return; }
      const t = fromHash() || "home";
      if (TABS.includes(t)) { setActiveTab(t); setShowSaved(t === "vocab"); }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    const want = "#" + activeTab;
    if (location.hash === want) return;
    if (!location.hash) history.replaceState(null, "", want);
    else history.pushState(null, "", want);
  }, [activeTab]);
  useEffect(() => {
    if (previewWord && !sheetOpenRef.current) {
      sheetOpenRef.current = true;
      history.pushState({ sheet: true }, "", location.hash);
    }
    if (!previewWord) sheetOpenRef.current = false;
  }, [previewWord]);
  function closePreview() {
    if (sheetOpenRef.current && history.state && history.state.sheet) history.back();
    else setPreviewWord(null);
  }

  // Deal a fresh deck as soon as the practice tab opens, so a card shows straight away.
  useEffect(() => {
    if (activeTab === "quiz" && practiceMode === "flash" && savedWords.length > 0 && (flashOrder.length === 0 || flashOrder.some((i) => i >= savedWords.length))) shuffleFlash();
  }, [activeTab, practiceMode, savedWords.length]); // eslint-disable-line react-hooks/exhaustive-deps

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

    const cacheKey = "parseit-cache:segment:v4:" + text;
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
      const res = await aiFetch("/api/segment", {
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
      const res = await aiFetch("/api/breakdown", {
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
    // Character breakdown uses AI, so it loads only when the learner asks.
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
  const rolesInSentence = Array.from(new Set(words.map((w) => w.role))).filter((r) => JZ_ROLE_COLORS[r] && r !== "อื่นๆ");
  const activeBreakdown = previewWord ? breakdowns[wordKey(previewWord)] : null;

  const dueWords = savedWords.filter(isDue);
  const todayDate = todayStr();
  const dailySentence = sentenceForDay(goal, todayDate);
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
  const weeklyActivity = activity.filter((date) => daysBetween(date, todayDate) >= 0 && daysBetween(date, todayDate) < 7).length;
  // Streak: one missed day per 7 days is a free rest day and does not break it.
  const streakInfo = (() => {
    let count = 0;
    let restUsedAt = -999;
    let restDays = 0;
    let offset = activity.includes(todayDate) ? 0 : 1;
    while (offset < 400) {
      const date = formatDateLocal(new Date(new Date(todayDate + "T00:00:00").getTime() - offset * 86400000));
      if (activity.includes(date)) {
        count += 1;
      } else {
        const prev = formatDateLocal(new Date(new Date(todayDate + "T00:00:00").getTime() - (offset + 1) * 86400000));
        // Bridge a single missing day if the day before was active and no rest day was used in the last 7.
        if (count > 0 && activity.includes(prev) && offset - restUsedAt >= 7) {
          restUsedAt = offset;
          restDays += 1;
        } else break;
      }
      offset += 1;
    }
    return { count, restDays, restUsedRecently: restUsedAt >= 0 && restUsedAt < 7 };
  })();
  const currentStreak = streakInfo.count;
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
    const learned = (w.reviewCount || 0) > 0;
    const statusOk = vocabFilter === "all" || (vocabFilter === "learned" ? learned : !learned);
    return textOk && hskOk && statusOk;
  });
  const learnedCount = savedWords.filter((w) => (w.reviewCount || 0) > 0).length;
  const todayStatsNow = dailyStats.date === todayDate ? dailyStats : { sentences: 0, newWords: 0, reviews: 0, listening: 0 };
  const missionTasks = [
    savedWords.length
      ? { key: "reviews", icon: "🔁", label: `ทบทวนคำ ${Math.min(missionReviews, savedWords.length)} คำ`, value: todayStatsNow.reviews || 0, target: Math.min(missionReviews, savedWords.length), cta: "ทบทวนคำ" }
      : { key: "newWords", icon: "⭐", label: "บันทึกคำใหม่ 3 คำ", value: todayStatsNow.newWords || 0, target: 3, cta: "แกะประโยคแล้วเก็บคำ" },
    { key: "sentences", icon: "🔍", label: "แกะประโยค 1 ประโยค", value: todayStatsNow.sentences || 0, target: 1, cta: "แกะประโยควันนี้" },
    { key: "listening", icon: "🎧", label: "ฟังเสียงภาษาจีน 3 ครั้ง", value: todayStatsNow.listening || 0, target: 3, cta: "ฟังประโยค" },
  ];
  const missionDone = missionTasks.filter((t) => t.value >= t.target).length;
  const missionComplete = missionDone === missionTasks.length;
  const nextMission = missionTasks.find((t) => t.value < t.target);
  function runMission(task) {
    if (!task) return;
    if (task.key === "reviews") {
      if (dueWords.length) startFlashcards(true);
      else { setActiveTab("quiz"); setShowSaved(false); setPracticeMode("flash"); }
    } else if (task.key === "listening") {
      speakChinese(dailySentence.hanzi);
      bumpDaily("listening");
    } else {
      setInput(dailySentence.hanzi);
      setActiveTab("parse");
      segment(dailySentence.hanzi);
    }
  }
  // A sentence sent from a public SEO page (/ci, /zi): /?s=我喜欢你
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const s = (params.get("s") || "").trim().slice(0, 200);
      if (!s || !/\p{Script=Han}/u.test(s)) return;
      window.history.replaceState(null, "", window.location.pathname);
      setShowOnboard(false); // show the answer first; the welcome comes on the next visit
      setInput(s);
      setActiveTab("parse");
      segment(s);
    } catch {}
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!missionComplete) return;
    try {
      if (localStorage.getItem("parseit:celebrated") === todayDate) return;
      localStorage.setItem("parseit:celebrated", todayDate);
    } catch {}
    setCelebrate(true);
  }, [missionComplete, todayDate]);

  // Share card: a picture of today's progress the learner can post.
  async function shareProgress() {
    try {
      setShareState("กำลังสร้างรูป…");
      const W = 1080, H = 1350;
      const canvas = document.createElement("canvas");
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext("2d");
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#FFF0E6"); g.addColorStop(0.55, "#FCE6E7"); g.addColorStop(1, "#EDEAF7");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.arc(W - 140, 160, 260, 0, Math.PI * 2); ctx.fill();
      if (document.fonts?.ready) await document.fonts.ready;
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = "/mascot/juju-success.webp"; });
      ctx.drawImage(img, W / 2 - 260, 170, 520, 520);
      ctx.textAlign = "center";
      ctx.fillStyle = "#3A2630";
      try {
        const logo = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = "/ahayo-wordmark.svg"; });
        const lh = 96, lw = lh * (logo.naturalWidth / logo.naturalHeight || 2.5);
        ctx.drawImage(logo, W / 2 - lw / 2, 48, lw, lh);
      } catch { ctx.font = "700 64px Poppins, sans-serif"; ctx.fillText("ahayo", W / 2, 120); }
      ctx.font = "700 76px 'Mali','Noto Sans Thai',sans-serif";
      ctx.fillText(currentStreak > 0 ? `เรียนต่อเนื่อง ${currentStreak} วัน` : "เริ่มเรียนภาษาจีนแล้ว!", W / 2, 800);
      ctx.fillStyle = "#F36D80"; ctx.fillRect(W / 2 - 120, 830, 240, 12);
      const cards = [["⭐", `${savedWords.length}`, "คำศัพท์"], ["🔁", `${totalReviews}`, "ครั้งที่ทบทวน"], ["🔍", `${stats.totalSentences || 0}`, "ประโยค"]];
      cards.forEach(([icon, num, label], i) => {
        const x = 110 + i * 300, y = 900;
        ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, 260, 230, 40) : ctx.rect(x, y, 260, 230); ctx.fill();
        ctx.fillStyle = "#38262D"; ctx.font = "60px sans-serif"; ctx.fillText(icon, x + 130, y + 80);
        ctx.font = "800 64px 'Noto Sans Thai',sans-serif"; ctx.fillText(num, x + 130, y + 160);
        ctx.fillStyle = "#8C777B"; ctx.font = "500 32px 'Noto Sans Thai',sans-serif"; ctx.fillText(label, x + 130, y + 205);
      });
      ctx.fillStyle = "#8C777B"; ctx.font = "500 36px 'Noto Sans Thai',sans-serif";
      ctx.fillText("เรียนภาษาจีนทีละประโยค กับจูจู 🐼", W / 2, 1250);
      const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
      const file = new File([blob], "juzi-progress.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "ความก้าวหน้าภาษาจีนของฉัน" });
        setShareState("");
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url; a.download = "juzi-progress.png"; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        setShareState("บันทึกรูปแล้ว");
        setTimeout(() => setShareState(""), 2500);
      }
    } catch (e) {
      setShareState(e?.name === "AbortError" ? "" : "สร้างรูปไม่สำเร็จ ลองใหม่อีกครั้งนะ");
    }
  }

  // HSK coverage: saved words against the official HSK 2.0 lists.
  const HSK_TOTALS = [150, 147, 298, 598, 1297, 2497];
  const hskKnown = HSK_TOTALS.map((_, i) => new Set(savedWords.filter((w) => String(w.hsk) === String(i + 1)).map((w) => w.hanzi)).size);
  const totalReviews = savedWords.reduce((sum, w) => sum + (w.reviewCount || 0), 0);
  const learningPoints = savedWords.length * 10 + totalReviews * 5 + (stats.totalSentences || 0) * 5;
  const nextReviewDays = dueWords.length ? 0 : savedWords.reduce((min, w) => {
    if (!w.lastReviewed) return 0;
    const n = Math.min(w.reviewCount || 0, REVIEW_INTERVALS.length - 1);
    const left = REVIEW_INTERVALS[n] - daysBetween(w.lastReviewed, todayStr());
    return Math.min(min, Math.max(0, left));
  }, Infinity);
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
    <div style={{ minHeight: "100vh", background: "linear-gradient(180deg, #FFF8F2 0%, #FFF1E8 100%)", fontFamily: "'Noto Sans Thai', 'Inter', sans-serif", color: C.ink }}>
      <style>{`

        /* Juzi warm illustrated mobile-first identity */
        .juzi-shell { max-width: 760px !important; color:#382B2D !important; padding-bottom:112px !important; }
        .juzi-header { border:0 !important; padding:8px 2px 12px !important; }
        .juzi-header img { border-radius:50% !important; box-shadow:none !important; }
        .juzi-header h1 { color:#3A2B32 !important; font-family:Georgia,serif !important; font-style:italic; }
        .juzi-header p { color:#927C7C !important; }\n        .juzi-header > div:last-child > button { display:none !important; }
        .juzi-tabs { position:fixed !important; z-index:80; bottom:max(9px,env(safe-area-inset-bottom)) !important; top:auto !important; left:50% !important; transform:translateX(-50%) !important; width:min(94%,560px) !important; display:flex !important; justify-content:space-around; padding:8px 6px !important; border:1px solid #F0DFD7 !important; border-radius:24px !important; background:rgba(255,252,249,.96) !important; box-shadow:0 8px 30px rgba(113,73,72,.15) !important; backdrop-filter:blur(16px); gap:2px !important; }
        .juzi-tabs button { flex:1 1 25%; min-width:0; min-height:52px !important; display:flex !important; flex-direction:column !important; align-items:center !important; justify-content:center !important; gap:3px !important; border:0 !important; border-radius:16px !important; color:#8E8585 !important; background:transparent !important; font-size:11px !important; }
        .juzi-tabs button[aria-current="page"] { color:#E94F78 !important; background:#FFF0F1 !important; }
        .juzi-home-v2 { display:flex; flex-direction:column; gap:15px; margin:10px 0 24px; }
        .juzi-home-v2 section { border:1px solid #F2E2D8; border-radius:25px; box-shadow:0 7px 22px rgba(135,91,77,.07); }
        .juzi-welcome-card { min-height:205px; position:relative; overflow:hidden; display:flex; align-items:center; padding:24px 20px; background:linear-gradient(135deg,#FFF1E8 0%,#FDE8E8 55%,#E9EDFF 100%); }
        .juzi-welcome-copy { position:relative; z-index:2; max-width:68%; }
        .juzi-eyebrow { color:#E66B83; font-size:12px; font-weight:800; letter-spacing:.03em; }
        .juzi-welcome-card h2 { margin:10px 0 7px; color:#382B2D; font-family:'Noto Sans Thai',sans-serif; font-size:clamp(25px,6vw,32px); line-height:1.3; }
        .juzi-welcome-card p { margin:0; color:#8A7074; font-size:13px; line-height:1.65; }
        .juzi-panda-illustration { position:absolute; right:12px; bottom:15px; width:34%; height:165px; display:grid; place-items:center; font-size:86px; filter:drop-shadow(0 7px 5px rgba(99,66,58,.12)); }
        .juzi-panda-illustration i { position:absolute; bottom:0; right:8px; font-size:37px; font-style:normal; transform:rotate(-12deg); }
        .juzi-flower { position:absolute; color:#F4A5AD; font-size:28px; opacity:.8; }
        .juzi-flower-one { right:8px; top:8px; } .juzi-flower-two { right:43%; bottom:10px; color:#F3C77B; }
        .juzi-home-compose { padding:17px !important; background:rgba(255,255,255,.94); }
        .juzi-compose-title { display:flex; gap:11px; align-items:center; margin-bottom:12px; }
        .juzi-compose-title>span { width:37px; height:37px; display:grid; place-items:center; border-radius:50%; background:#FFF0F0; color:#E95A7D; font-size:21px; }
        .juzi-compose-title strong,.juzi-section-heading strong { display:block; color:#44353A; font-size:16px; }
        .juzi-compose-title small,.juzi-section-heading span { display:block; color:#9A8587; font-size:12px; margin-top:2px; }
        .juzi-home-textarea { display:block; width:100%; min-height:76px !important; resize:vertical; border:1px solid #F0E2DC !important; border-radius:18px !important; padding:14px !important; background:#FFFCFA !important; color:#382B2D !important; font:22px/1.6 'Noto Serif SC',serif !important; }
        .juzi-compose-bottom { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-top:11px; color:#9A8587; font-size:12px; }
        .juzi-compose-bottom span button { border:0; background:none; color:#E45B7C; text-decoration:underline; padding:0; font:inherit; }
        .juzi-submit,.juzi-review-cta { display:inline-flex; align-items:center; justify-content:center; gap:9px; min-height:46px; border:0; border-radius:999px; padding:0 21px; color:white; background:linear-gradient(100deg,#F05A7B,#F17C8D); font-size:14px; font-weight:800; box-shadow:0 5px 13px rgba(233,83,121,.22); }
        .juzi-submit:disabled { opacity:.45; }
        .juzi-pinyin-inline { display:flex; align-items:center; flex-wrap:wrap; gap:7px; margin-top:10px; padding:11px; border-radius:15px; background:#FFF5F0; }
        .juzi-pinyin-inline input { flex:1 1 100%; min-width:0; padding:10px 12px; border:1px solid #F0DED7; border-radius:12px; background:white; font-size:14px; }
        .juzi-pinyin-inline button { padding:7px 12px; border:1px solid #F1D9D8; border-radius:12px; background:white; font:20px 'Noto Serif SC',serif; }
        .juzi-home-examples { padding:4px 2px; }
        .juzi-section-heading { display:flex; justify-content:space-between; align-items:baseline; gap:8px; margin:0 3px 9px; }
        .juzi-section-heading span { margin:0; }
        .juzi-example-card { display:flex; align-items:center; gap:12px; width:100%; text-align:left; padding:13px; margin-top:8px; border:1px solid #F1E3DB; border-radius:22px; background:#FFFCF9; box-shadow:0 4px 14px rgba(135,91,77,.05); }
        .juzi-example-card>span:nth-child(2) { flex:1; min-width:0; }
        .juzi-example-card b { display:block; color:#382B2D; font:700 20px 'Noto Serif SC',serif; }
        .juzi-example-card small { display:block; color:#8E7C7E; font-size:12px; margin-top:3px; }
        .juzi-example-play { width:36px; height:36px; display:grid; place-items:center; flex-shrink:0; border-radius:50%; color:#E95A7D; background:#FFE8E9; font-size:13px; }
        .juzi-example-arrow { color:#D2A2A4; font-size:25px; }
        .juzi-daily-line { padding:18px; border-radius:23px; border:1px solid #F1E1D8; background:linear-gradient(135deg,#FFF5E9,#FFF0F0); text-align:center; }
        .juzi-daily-line>div { display:flex; align-items:center; justify-content:space-between; gap:8px; }
        .juzi-daily-line>div button { display:flex; align-items:center; gap:5px; border:0; background:rgba(255,255,255,.7); color:#E45B7C; border-radius:30px; padding:8px 11px; }
        .juzi-daily-line>strong { display:block; margin-top:10px; color:#382B2D; font:700 29px 'Noto Serif SC',serif; }
        .juzi-daily-line>span { display:block; color:#8C7AA4; font-size:13px; margin-top:4px; }
        .juzi-daily-line p { margin:5px 0 0; color:#6F5B60; font-size:14px; }
        .juzi-review-cta { width:100%; min-height:50px; }
        .juzi-parse-view,.juzi-quiz-view { margin-top:14px !important; }\n        .juzi-practice-empty { padding:30px 20px; text-align:center; border:1px solid #F0E1D8; border-radius:24px; background:#FFFCF9; box-shadow:0 8px 24px rgba(135,91,77,.07); }\n        .juzi-practice-empty h2 { margin:8px 0 5px; color:#44353A; font-size:22px; }\n        .juzi-practice-empty p { max-width:340px; margin:0 auto 12px; color:#927C7C; font-size:13px; line-height:1.65; }\n        .juzi-practice-count { color:#E45B7C; font-weight:800; font-size:13px; margin:12px 0; }\n        .juzi-practice-empty button { display:inline-flex; align-items:center; gap:8px; min-height:46px; padding:0 18px; border:0; border-radius:999px; color:white; background:linear-gradient(100deg,#F05A7B,#F17C8D); font-weight:800; }
        .juzi-parse-input,.juzi-quiz-view>div,.juzi-dashboard-view>div { border:1px solid #F0E1D8 !important; border-radius:24px !important; background:#FFFCF9 !important; box-shadow:0 8px 24px rgba(135,91,77,.07) !important; }
        .juzi-shell button { min-height:42px; }
        .juzi-shell input,.juzi-shell select { min-height:42px; border-radius:13px !important; }
        @media(min-width:900px){.juzi-shell{max-width:760px !important;padding-left:20px !important;padding-right:20px !important}.juzi-welcome-card{min-height:245px}.juzi-panda-illustration{font-size:112px;height:205px}}
        @media(max-width:480px){.juzi-shell{padding:10px 12px 112px !important}.juzi-header p{display:none}.juzi-welcome-card{min-height:190px;padding:19px 16px}.juzi-panda-illustration{font-size:70px;width:35%;height:145px}.juzi-welcome-copy{max-width:70%}.juzi-compose-bottom{align-items:stretch}.juzi-submit{width:100%}.juzi-example-card b{font-size:18px}}
        body { background: #FFF7F0; color: #382B2D; }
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

        /* JUZI DESIGN SYSTEM — reference-matched art direction */
        :root { color-scheme: light; --juzi-ink:#38262D; --juzi-muted:#8C777B; --juzi-paper:#FFF8F2; --juzi-card:#FFFEFC; --juzi-line:#F2E4DE; --juzi-pink:#F75876; --juzi-pink-deep:#E74769; --juzi-peach:#FFE9DC; --juzi-lilac:#EEE9F6; --juzi-green:#8EB65D; --juzi-blue:#5797D8; }
        html,body { background:var(--juzi-paper) !important; color:var(--juzi-ink) !important; }
        body { font-family:'Noto Sans Thai','Inter',sans-serif !important; }
        .juzi-shell { width:100% !important; max-width:790px !important; padding:16px 20px 124px !important; color:var(--juzi-ink) !important; font-family:'Noto Sans Thai','Inter',sans-serif !important; letter-spacing:0 !important; }
        .juzi-header { display:flex !important; align-items:center !important; padding:2px 4px 13px !important; margin:0 0 9px !important; border:0 !important; }
        .juzi-brand-lockup { display:flex; flex-direction:column; align-items:flex-start; gap:0; }
        .juzi-wordmark { position:relative; margin:0 !important; color:#3D2930 !important; font:700 37px/1 'Mali','Noto Sans Thai',sans-serif !important; letter-spacing:-2.6px !important; }
        .juzi-wordmark span { position:absolute; top:-8px; right:-17px; color:#F2B35F; font:700 15px/1 'Mali',sans-serif; transform:rotate(14deg); }
        .juzi-brand-tagline { margin:4px 0 0 !important; color:#A28B8D !important; font:500 10px/1.4 'Noto Sans Thai',sans-serif !important; }
        .juzi-header > div:last-child > div { padding:5px 9px !important; border:1px solid var(--juzi-line) !important; border-radius:999px !important; background:#FFFEFC !important; }
        .juzi-header > div:last-child > button { display:none !important; }
        .juzi-home-v2 { display:flex !important; flex-direction:column !important; gap:15px !important; margin:3px 0 28px !important; }
        .juzi-home-v2 section { border:1px solid var(--juzi-line) !important; border-radius:25px !important; box-shadow:0 7px 22px rgba(111,72,75,.065) !important; }
        .juzi-welcome-card { position:relative !important; isolation:isolate; min-height:330px !important; overflow:hidden !important; padding:0 !important; background:linear-gradient(145deg,#FFF0E6 0%,#FCE6E7 57%,#EDEAF7 100%) !important; }
        .juzi-welcome-card::before { content:""; position:absolute; z-index:-1; width:300px; height:300px; right:-112px; top:-158px; border-radius:50%; background:rgba(255,255,255,.48); }
        .juzi-welcome-card::after { content:""; position:absolute; z-index:0; left:0; right:0; bottom:0; height:88px; background:linear-gradient(180deg,rgba(255,248,242,0),rgba(255,248,242,.78)); pointer-events:none; }
        .juzi-welcome-copy { position:static !important; max-width:none !important; }
        .juzi-eyebrow { position:absolute !important; z-index:3 !important; top:31px !important; right:6% !important; width:42% !important; max-width:178px !important; min-height:100px; display:flex; align-items:center; justify-content:center; padding:15px 17px !important; border:1px solid rgba(255,255,255,.9); border-radius:42% 48% 44% 50% / 42% 45% 52% 50%; background:rgba(255,253,249,.91) !important; box-shadow:0 7px 20px rgba(139,96,93,.09); color:#38262D !important; font:700 15px/1.55 'Mali','Noto Sans Thai',sans-serif !important; letter-spacing:0 !important; text-align:center; }
        .juzi-panda-illustration { position:absolute !important; z-index:2 !important; left:-2% !important; right:auto !important; bottom:42px !important; width:63% !important; height:67% !important; display:block !important; }
        .juzi-panda-art { display:block !important; width:100% !important; height:100% !important; object-fit:contain !important; object-position:center bottom !important; filter:drop-shadow(0 8px 11px rgba(105,65,59,.13)) !important; animation:juzi-panda-float 5.8s ease-in-out infinite; }
        @keyframes juzi-panda-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }
        .juzi-welcome-headline { position:absolute !important; z-index:4 !important; left:0 !important; right:0 !important; bottom:12px !important; width:100% !important; margin:0 !important; color:#38262D !important; font:700 clamp(25px,6.5vw,33px)/1.25 'Mali','Noto Sans Thai',sans-serif !important; letter-spacing:-.7px !important; text-align:center !important; text-shadow:0 1px rgba(255,255,255,.75); }
        .juzi-welcome-headline::after { content:""; display:block; width:86px; height:5px; margin:5px auto 0; border-radius:99px; background:#F36D80; transform:rotate(-2deg); }
        .juzi-flower { display:none !important; }
        .juzi-home-compose { padding:18px !important; background:var(--juzi-card) !important; }
        .juzi-compose-title { display:flex !important; gap:11px !important; align-items:center !important; margin-bottom:13px !important; }
        .juzi-compose-title>span { width:39px !important; height:39px !important; display:grid !important; place-items:center !important; border-radius:50% !important; background:#FFF0F1 !important; color:var(--juzi-pink) !important; font-size:21px !important; }
        .juzi-compose-title strong,.juzi-section-heading strong { color:var(--juzi-ink) !important; font:700 16px/1.4 'Mali','Noto Sans Thai',sans-serif !important; }
        .juzi-compose-title small,.juzi-section-heading span { color:#9A8587 !important; font-size:11.5px !important; }
        .juzi-home-textarea { display:block !important; width:100% !important; min-height:82px !important; padding:14px 15px !important; border:1px solid #F0DFD9 !important; border-radius:19px !important; background:#FFFCFA !important; color:var(--juzi-ink) !important; font:22px/1.6 'Noto Serif SC',serif !important; box-shadow:inset 0 2px 5px rgba(110,72,75,.025) !important; }
        .juzi-home-textarea:focus { border-color:#F2A0AA !important; box-shadow:0 0 0 4px rgba(247,88,118,.12) !important; outline:0 !important; }
        .juzi-compose-bottom { display:flex !important; align-items:center !important; justify-content:space-between !important; gap:10px !important; margin-top:12px !important; color:#9A8587 !important; font-size:11.5px !important; }
        .juzi-compose-bottom span button { color:var(--juzi-pink-deep) !important; }
        .juzi-submit,.juzi-review-cta,.juzi-progress-action { min-height:47px !important; border:0 !important; border-radius:999px !important; padding:0 22px !important; color:#fff !important; background:linear-gradient(105deg,#F34F73,#F77D8C) !important; box-shadow:0 6px 15px rgba(231,71,105,.2) !important; font:700 14px 'Mali','Noto Sans Thai',sans-serif !important; }
        .juzi-submit:disabled { opacity:.45 !important; }
        .juzi-pinyin-inline { border:1px solid #F3E2DE !important; background:#FFF5F1 !important; }
        .juzi-pinyin-inline input { border-color:#F0DFD9 !important; }
        .juzi-home-examples { padding:1px 2px !important; }
        .juzi-section-heading { display:flex !important; justify-content:space-between !important; align-items:baseline !important; gap:8px !important; margin:0 4px 10px !important; }
        .juzi-example-card { display:flex !important; align-items:center !important; gap:12px !important; min-height:82px !important; padding:13px 15px !important; border:1px solid var(--juzi-line) !important; border-radius:22px !important; background:#FFFEFC !important; box-shadow:0 4px 14px rgba(115,76,78,.045) !important; }
        .juzi-example-card b { color:var(--juzi-ink) !important; font:700 20px 'Noto Serif SC',serif !important; }
        .juzi-example-card small { color:#927D81 !important; font-size:11.5px !important; }
        .juzi-example-play { width:37px !important; height:37px !important; display:grid !important; place-items:center !important; border-radius:50% !important; color:#E97835 !important; background:#FFE8D1 !important; }
        .juzi-example-arrow { color:#D8A2A8 !important; }
        .juzi-daily-line { padding:18px !important; border-color:#F2E2DA !important; border-radius:22px !important; background:linear-gradient(130deg,#FFF3E7,#FFF0F1 72%,#F6EFF7) !important; }
        .juzi-daily-line>strong { color:var(--juzi-ink) !important; font:700 clamp(25px,6vw,31px) 'Noto Serif SC',serif !important; }
        .juzi-daily-line>span { color:#947C86 !important; font-size:12px !important; }
        .juzi-daily-line p { color:#725E64 !important; font-size:13px !important; }
        .juzi-daily-line>div button { min-height:36px !important; color:var(--juzi-pink-deep) !important; background:rgba(255,255,255,.84) !important; }
        .juzi-review-cta { width:100% !important; }
        .juzi-tabs { position:fixed !important; z-index:90 !important; left:50% !important; right:auto !important; top:auto !important; bottom:max(10px,env(safe-area-inset-bottom)) !important; transform:translateX(-50%) !important; width:min(92%,430px) !important; display:flex !important; flex-direction:row !important; gap:3px !important; padding:7px !important; margin:0 !important; border:1px solid #F0DFD9 !important; border-radius:23px !important; background:rgba(255,253,250,.95) !important; box-shadow:0 10px 30px rgba(109,73,78,.14) !important; backdrop-filter:blur(18px) !important; }
        .juzi-tabs button { flex:1 1 25% !important; min-width:0 !important; min-height:52px !important; padding:5px 3px !important; display:flex !important; flex-direction:column !important; align-items:center !important; justify-content:center !important; gap:4px !important; border:0 !important; border-radius:15px !important; background:transparent !important; color:#9C898D !important; font:600 10px 'Noto Sans Thai',sans-serif !important; }
        .juzi-tabs button svg { width:19px !important; height:19px !important; stroke-width:1.8 !important; }
        .juzi-tabs button[aria-current="page"] { color:#E84F70 !important; background:#FFF0F1 !important; }
        .juzi-tabs button[aria-current="page"]::after { display:none !important; }
        .juzi-shell { color:var(--juzi-ink) !important; }
        .juzi-shell h1,.juzi-shell h2,.juzi-shell h3,.juzi-shell h4 { font-family:'Mali','Noto Sans Thai',sans-serif !important; }
        .juzi-shell button { font-family:'Noto Sans Thai','Inter',sans-serif !important; }
        .juzi-shell button:focus-visible { outline:3px solid rgba(247,88,118,.24) !important; outline-offset:2px !important; }
        .juzi-shell input,.juzi-shell select,.juzi-shell textarea { border-color:#F0DFD9 !important; border-radius:14px !important; color:var(--juzi-ink) !important; font-family:'Noto Sans Thai',sans-serif; }
        .juzi-shell input:focus,.juzi-shell select:focus,.juzi-shell textarea:focus { border-color:#F2A0AA !important; box-shadow:0 0 0 4px rgba(247,88,118,.11) !important; outline:0 !important; }
        .juzi-parse-view,.juzi-quiz-view,.juzi-progress-view { max-width:790px !important; margin:8px auto 0 !important; }
        .juzi-parse-input,.juzi-quiz-view>div,.juzi-dashboard-view>div { border:1px solid var(--juzi-line) !important; border-radius:23px !important; background:var(--juzi-card) !important; box-shadow:0 7px 22px rgba(115,76,78,.055) !important; }
        .juzi-word-studio { border-color:var(--juzi-line) !important; }
        .juzi-word-hero { background:linear-gradient(135deg,#FBE3E5,#FFF0E2 56%,#EEE9F6) !important; color:var(--juzi-ink) !important; }
        .juzi-word-glyph { color:#A84D67 !important; }
        .juzi-word-step { color:#795C63 !important; background:rgba(255,255,255,.65) !important; border-color:rgba(194,145,151,.35) !important; }
        .juzi-progress-hero { background:linear-gradient(125deg,#F8E1E4,#FFF0E2 60%,#EEE9F6) !important; color:var(--juzi-ink) !important; }
        .juzi-progress-hero h2,.juzi-progress-section-heading h3,.juzi-sentence-panel h3 { color:var(--juzi-ink) !important; }
        .juzi-progress-eyebrow,.juzi-progress-kicker { color:#D96B82 !important; }
        .juzi-progress-track { background:#F5DDE0 !important; }
        .juzi-progress-track span { background:linear-gradient(90deg,#F36A83,#F5B27D) !important; }
        .juzi-progress-panel,.juzi-progress-metric { border-color:var(--juzi-line) !important; box-shadow:0 6px 20px rgba(115,76,78,.045) !important; }
        .juzi-practice-empty { border-color:var(--juzi-line) !important; background:#FFFEFC !important; }
        .juzi-practice-empty h2 { color:var(--juzi-ink) !important; font-family:'Mali','Noto Sans Thai',sans-serif !important; }
        .juzi-practice-empty button { background:linear-gradient(105deg,#F34F73,#F77D8C) !important; font-family:'Mali','Noto Sans Thai',sans-serif !important; }
        .juzi-shell .cj-word { border-color:#F0E2DC !important; border-radius:17px !important; background:#FFFEFC !important; box-shadow:0 4px 14px rgba(115,76,78,.045) !important; }
        .juzi-shell .cj-word button div:first-child { color:var(--juzi-ink); }
        .juzi-shell .cj-opt { border-radius:16px !important; border-color:#F0E2DC !important; }
        @media(min-width:900px) {
          .juzi-shell { max-width:790px !important; padding-left:24px !important; padding-right:24px !important; }
          .juzi-welcome-card { min-height:350px !important; }
          .juzi-panda-illustration { width:57% !important; height:74% !important; }
          .juzi-eyebrow { top:38px !important; right:8% !important; width:38% !important; }
        }
        @media(max-width:640px) {
          .juzi-shell { padding:11px 13px 116px !important; }
          .juzi-header { padding:2px 3px 11px !important; }
          .juzi-wordmark { font-size:34px !important; }
          .juzi-brand-tagline { font-size:9.5px !important; }
          .juzi-home-v2 { gap:12px !important; margin-top:2px !important; }
          .juzi-welcome-card { min-height:306px !important; }
          .juzi-panda-illustration { left:-4% !important; bottom:42px !important; width:65% !important; height:65% !important; }
          .juzi-eyebrow { top:25px !important; right:4% !important; width:43% !important; min-height:92px !important; padding:12px 10px !important; font-size:13.5px !important; }
          .juzi-welcome-headline { bottom:10px !important; font-size:25px !important; }
          .juzi-compose-bottom { align-items:stretch !important; }
          .juzi-submit { width:100% !important; }
          .juzi-example-card { padding:12px !important; gap:10px !important; }
          .juzi-example-card b { font-size:18px !important; }
          .juzi-tabs { width:calc(100% - 24px) !important; bottom:max(8px,env(safe-area-inset-bottom)) !important; }
        }
        @media(prefers-reduced-motion:reduce) { .juzi-panda-art { animation:none !important; } }
        /* JZ MODERN — matches the pastel showcase mockup */
        .juzi-shell { max-width:480px !important; animation:none !important; transform:none !important; }
        .juzi-shell:has(.jz-home) > .juzi-header { display:none !important; }
        .jz-home { gap:14px !important; margin:0 0 24px !important; }
        .jz-home > section { border:0 !important; box-shadow:none !important; border-radius:0 !important; }
        .jz-home > .jz-hero { position:relative; height:clamp(330px,92vw,400px); margin:-11px -13px 0 !important; overflow:hidden; background:url(/hero-scene.svg) center top/cover no-repeat, #FCE6E0; border-radius:0 0 34px 34px !important; isolation:isolate; }
        .jz-hero::after { content:""; position:absolute; left:-10%; right:-10%; bottom:-38px; height:130px; z-index:1; border-radius:50% 50% 0 0; background:#FFF8F2; }
        .jz-hero-logo { position:absolute; top:22px; left:22px; z-index:3; color:#3A2630; font:700 38px/1 'Mali','Georgia',serif; font-style:italic; letter-spacing:-1.5px; }
        .jz-hero-logo span { color:#F36D80; font-size:13px; vertical-align:top; margin-left:2px; font-style:normal; }
        .jz-hero-bubble { position:absolute; z-index:3; top:78px; right:6%; padding:13px 17px; background:rgba(255,255,255,.93); border-radius:22px; color:#3A2630; font:600 14px/1.5 'Mali','Noto Sans Thai',sans-serif; box-shadow:0 8px 22px rgba(138,85,90,.12); }
        .jz-hero-bubble::after { content:""; position:absolute; left:-9px; bottom:22px; border:9px solid transparent; border-right-color:rgba(255,255,255,.93); border-left:0; }
        .jz-hero-panda { position:absolute; z-index:2; left:3%; top:74px; width:min(46%,210px); height:auto; filter:drop-shadow(0 10px 14px rgba(105,65,59,.16)); animation:juzi-panda-float 5.8s ease-in-out infinite; }
        .jz-hero-title { position:absolute; z-index:3; left:0; right:0; bottom:16px; margin:0 !important; text-align:center; color:#38262D !important; font:700 clamp(27px,7.6vw,34px)/1.25 'Mali','Noto Sans Thai',sans-serif !important; transform:rotate(-2deg); }
        .jz-hero-title::after { content:""; display:block; width:110px; height:6px; margin:4px auto 0; border-radius:99px; background:#F36D80; transform:translateX(12px); }
        .jz-compose { display:flex; align-items:center; gap:10px; padding:7px 7px 7px 18px; margin:0 2px; background:#FFFFFF; border:1px solid #F3E4DE; border-radius:999px; box-shadow:0 8px 22px rgba(138,85,90,.08); }
        .jz-compose:focus-within { border-color:#F2A0AA; box-shadow:0 0 0 4px rgba(247,88,118,.12); }
        .jz-compose-icon { color:#9C8589; flex:0 0 auto; }
        .juzi-shell .jz-compose-input { flex:1 1 auto; min-width:0; border:0 !important; outline:0 !important; box-shadow:none !important; background:transparent !important; padding:9px 0 !important; font-size:15px !important; color:#38262D !important; }
        .jz-compose-go { flex:0 0 auto; width:46px; height:46px; border:0; border-radius:50%; display:grid; place-items:center; color:#fff; background:linear-gradient(135deg,#F34F73,#F77D8C); box-shadow:0 6px 14px rgba(243,79,115,.32); cursor:pointer; }
        .jz-compose-go:disabled { opacity:.5; cursor:default; box-shadow:none; }
        .jz-compose-help { margin:-6px 0 0 20px; color:#A08A8D; font-size:11.5px; }
        .jz-compose-help button { border:0; background:none; padding:0; color:#E74769; font-weight:700; cursor:pointer; text-decoration:underline; text-underline-offset:3px; }
        .jz-example { padding:0 2px !important; }
        .jz-example-head { display:flex; flex-direction:column; margin:4px 4px 10px; }
        .jz-example-head strong { color:#38262D; font:700 16px/1.4 'Mali','Noto Sans Thai',sans-serif; }
        .jz-example-head span { color:#A08A8D; font-size:12.5px; }
        .jz-example-card { position:relative; display:flex; align-items:center; gap:12px; padding:18px 18px 18px 22px; background:#FFFFFF; border:1px solid #F3E4DE; border-radius:24px; box-shadow:0 8px 22px rgba(138,85,90,.07); }
        .jz-example-body { flex:1; min-width:0; display:flex; flex-direction:column; align-items:flex-start; gap:3px; padding:0; border:0; background:none; text-align:left; cursor:pointer; }
        .jz-example-body b { color:#38262D; font:700 23px/1.3 'Noto Serif SC',serif; }
        .jz-example-body small { color:#8C777B; font-size:13px; }
        .jz-example-play { flex:0 0 auto; width:44px; height:44px; border:0; border-radius:50%; display:grid; place-items:center; color:#E97835; background:#FFE8D1; font-size:15px; cursor:pointer; }
        .jz-review-pill { align-self:center; min-width:min(78%,300px); min-height:50px; margin-top:4px; border:0; border-radius:999px; padding:0 26px; color:#3A2630; background:linear-gradient(180deg,#FFD9DC,#FDC5CB); font:700 16px 'Mali','Noto Sans Thai',sans-serif; box-shadow:0 8px 18px rgba(243,111,128,.18); cursor:pointer; }
        .jz-review-pill span { margin-right:6px; }
        .jz-tabbar { position:fixed !important; top:auto !important; z-index:95 !important; height:auto !important; left:0 !important; right:0 !important; transform:none !important; bottom:0 !important; width:100% !important; max-width:none !important; margin:0 !important; padding:8px max(12px,calc(50% - 228px)) max(10px,env(safe-area-inset-bottom)) !important; border:0 !important; border-top:1px solid #F3E4DE !important; border-radius:26px 26px 0 0 !important; background:rgba(255,253,251,.97) !important; box-shadow:0 -8px 24px rgba(138,85,90,.08) !important; backdrop-filter:blur(10px); display:flex !important; }
        .jz-tabbar button { flex:1 1 25% !important; min-height:54px !important; display:flex !important; flex-direction:column !important; align-items:center !important; justify-content:center !important; gap:3px !important; border:0 !important; border-radius:16px !important; background:transparent !important; color:#8C777B !important; font-size:11.5px !important; font-weight:600 !important; cursor:pointer; }
        .jz-tabbar button[aria-current="page"] { color:#F04E72 !important; background:transparent !important; font-weight:800 !important; box-shadow:none !important; }
        .jz-tabbar button:hover { transform:none !important; background:#FFF4F5 !important; }
        .jz-tabbar button::before,.jz-tabbar button::after { display:none !important; }
        .jz-tabbar button svg { width:23px !important; height:23px !important; }
        @media(max-width:640px) { .jz-home > .jz-hero { margin:-11px -13px 0 !important; } }
        @media(min-width:641px) { .jz-home > .jz-hero { margin:0 !important; border-radius:34px !important; } }
        @media(prefers-reduced-motion:reduce) { .jz-hero-panda { animation:none !important; } }
        /* JZ parse view */
        .juzi-parse-view { display:flex; flex-direction:column; gap:12px; }
        .jz-parse-compose { padding-left:6px !important; }
        .jz-icon-btn { flex:0 0 auto; width:40px; height:40px; border:0; border-radius:50%; display:grid; place-items:center; background:transparent; color:#5E4A50; cursor:pointer; }
        .jz-icon-btn:hover { background:#FFF0F2; }
        .jz-icon-btn:disabled { opacity:.35; cursor:default; }
        .jz-error { color:#C2415D; font-size:13.5px; margin:0 6px; }
        .jz-result { display:flex; flex-direction:column; gap:14px; transition:opacity .4s ease; }
        .jz-result-top { display:flex; align-items:center; gap:4px; }
        .jz-hsk-chip { padding:4px 11px; border-radius:999px; background:linear-gradient(90deg,#FFB3C0,#F77D8C); color:#fff; font-size:12px; font-weight:800; }
        .jz-sentence { display:flex; flex-wrap:wrap; justify-content:center; align-items:flex-end; gap:4px 6px; padding:6px 4px 2px; }
        .jz-sentence-word { display:flex; flex-direction:column; align-items:center; gap:2px; padding:4px 3px; border:0; background:none; cursor:pointer; border-radius:12px; }
        .jz-sentence-word:hover { background:#FFF3F4; }
        .jz-sentence-word small { color:#8C777B; font-size:12.5px; }
        .jz-sentence-word b { color:#38262D; font:700 clamp(30px,8.6vw,40px)/1.15 'Noto Serif SC',serif; }
        .jz-sentence-word i { display:block; width:100%; height:4px; border-radius:99px; margin-top:3px; }
        .jz-sentence-punct { color:#38262D; font:700 clamp(30px,8.6vw,40px)/1.15 'Noto Serif SC',serif; padding-bottom:12px; }
        .jz-listen-pill { align-self:center; display:inline-flex; align-items:center; gap:10px; min-height:52px; padding:0 30px; border:1.5px solid #F7B8C3; border-radius:999px; background:linear-gradient(180deg,#FFF5F6,#FFE6EA); color:#3A2630; font:700 16px 'Mali','Noto Sans Thai',sans-serif; box-shadow:0 6px 16px rgba(243,111,128,.15); cursor:pointer; }
        .jz-wave { display:inline-flex; align-items:center; gap:2px; height:20px; }
        .jz-wave i { width:3px; border-radius:2px; background:#F04E72; animation:jz-wave 1s ease-in-out infinite; }
        .jz-wave i:nth-child(1){height:8px} .jz-wave i:nth-child(2){height:16px;animation-delay:.1s} .jz-wave i:nth-child(3){height:20px;animation-delay:.2s} .jz-wave i:nth-child(4){height:14px;animation-delay:.3s} .jz-wave i:nth-child(5){height:8px;animation-delay:.4s}
        @keyframes jz-wave { 0%,100%{transform:scaleY(1)} 50%{transform:scaleY(.55)} }
        .jz-legend { display:flex; flex-wrap:wrap; justify-content:center; gap:6px 16px; padding:8px 14px; margin:0 auto; border-radius:999px; background:#FFF6F3; color:#5E4A50; font-size:13px; }
        .jz-legend span { display:inline-flex; align-items:center; gap:6px; }
        .jz-legend i { width:9px; height:9px; border-radius:50%; display:inline-block; }
        .jz-card { padding:16px 18px; border-radius:22px; background:#FFF5EC; border:1px solid #F7E5D6; }
        .jz-card-title { display:flex; align-items:center; gap:8px; flex-wrap:wrap; color:#38262D; font:700 16px 'Mali','Noto Sans Thai',sans-serif; }
        .jz-card p { margin:8px 0 0 30px; color:#4A383E; font-size:15px; line-height:1.6; }
        .jz-card .jz-tag { padding:2px 9px; border-radius:999px; background:#fff; border:1px solid #F0DFD9; font:600 11px 'Noto Sans Thai',sans-serif; color:#8C777B; }
        .jz-pattern { background:#F6F3FB; border-color:#ECE6F5; }
        .jz-meaning > div:last-child, .jz-meaning > button:last-child { margin-left:30px; }
        .jz-subhead { display:flex; align-items:center; gap:8px; margin:4px 4px -4px; color:#38262D; font:700 15px 'Mali','Noto Sans Thai',sans-serif; }
        .jz-chip-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(78px,1fr)); gap:9px; }
        .jz-word-chip { position:relative; display:flex; flex-direction:column; align-items:center; gap:3px; padding:12px 6px 10px; border:1px solid #E8E4F3; border-radius:18px; background:#F3F1FA; cursor:pointer; }
        .jz-word-chip:nth-child(4n+2) { background:#EEF3FC; border-color:#E0E8F7; }
        .jz-word-chip:nth-child(4n+3) { background:#F8F1F8; border-color:#F0E2EF; }
        .jz-word-chip:nth-child(4n+4) { background:#EEF6F7; border-color:#DDECEE; }
        .jz-word-chip b { color:#38262D; font:700 21px 'Noto Serif SC',serif; }
        .jz-word-chip small { color:#7A666B; font-size:12px; text-align:center; line-height:1.3; }
        .jz-chip-star { position:absolute; top:7px; right:8px; color:#F04E72; }
        .jz-save-all { display:flex; align-items:center; justify-content:center; gap:10px; min-height:58px; border:0; border-radius:999px; color:#fff; background:linear-gradient(105deg,#F34F73,#F77D8C); font:700 17px 'Mali','Noto Sans Thai',sans-serif; box-shadow:0 10px 22px rgba(243,79,115,.28); cursor:pointer; }
        .jz-save-all:disabled { background:#F3E4E6; color:#8C777B; box-shadow:none; cursor:default; }
        @media(prefers-reduced-motion:reduce) { .jz-wave i { animation:none !important; } }
        /* JZ word sheet */
        .juzi-word-sheet-backdrop { background:rgba(70,40,48,.38) !important; backdrop-filter:blur(2px) !important; }
        .juzi-word-studio { width:min(100%,480px) !important; max-height:90vh !important; border:0 !important; border-radius:32px 32px 0 0 !important; background:#FFFDFB !important; box-shadow:0 -14px 40px rgba(90,50,58,.18) !important; padding-bottom:max(22px,env(safe-area-inset-bottom)) !important; }
        .jz-sheet-grab { width:46px; height:5px; margin:10px auto 0; border-radius:99px; background:#E6D9D6; }
        .jz-sheet-close { position:absolute; top:14px; right:16px; z-index:3; width:40px; height:40px; border:0; border-radius:50%; display:grid; place-items:center; background:transparent; color:#3A2630; cursor:pointer; }
        .jz-sheet-body { padding:18px 20px 6px; display:flex; flex-direction:column; gap:12px; }
        .jz-sheet-head { display:flex; align-items:center; gap:14px; flex-wrap:wrap; padding-right:40px; }
        .jz-sheet-head b { color:#38262D; font:700 clamp(48px,14vw,62px)/1.05 'Noto Serif SC',serif; }
        .jz-sheet-head span { color:#3A2630; font-size:22px; font-weight:600; }
        .jz-sheet-speak { width:40px; height:40px; border:0; border-radius:50%; display:grid; place-items:center; color:#F04E72; background:#FFE8EC; cursor:pointer; }
        .jz-sheet-tags { display:flex; flex-wrap:wrap; gap:8px; }
        .jz-pill { padding:6px 14px; border-radius:999px; background:#F4EFF7; color:#5E4A50; font-size:13px; font-weight:700; }
        .jz-pill-peach { background:#FFE9DA; color:#B5603A; }
        .jz-pill-lilac { background:#EEEAF8; color:#6F5E98; }
        .jz-sheet-card { background:#FBF6F3 !important; border-color:#F2E8E3 !important; position:relative; }
        .jz-sheet-card p { margin-left:30px !important; }
        .jz-dict { color:#8C777B !important; font-size:13px !important; }
        .jz-example-line { display:flex; flex-direction:column; align-items:flex-start; gap:3px; margin:8px 70px 0 30px; padding:0; border:0; background:none; text-align:left; cursor:pointer; }
        .jz-example-line b { color:#38262D; font:700 20px 'Noto Serif SC',serif; }
        .jz-example-line small { color:#7A666B; font-size:13px; }
        .jz-sheet-juju { position:absolute; right:12px; bottom:10px; width:64px; height:64px; }
        .jz-sheet-save { min-height:54px !important; font-size:16px !important; }
        .jz-sheet-secondary { display:flex; align-items:center; justify-content:center; gap:9px; min-height:50px; border:0; border-radius:999px; background:#F4EEEC; color:#3A2630; font:700 15px 'Mali','Noto Sans Thai',sans-serif; cursor:pointer; }
        /* JZ vocab box */
        .jz-vocab { display:flex; flex-direction:column; gap:12px; margin:4px 0 18px; }
        .jz-vocab-head { position:relative; display:flex; align-items:center; gap:12px; padding:6px 4px; }
        .jz-vocab-box { font-size:36px; }
        .jz-vocab-head h2 { margin:0; color:#38262D; font:700 22px 'Mali','Noto Sans Thai',sans-serif !important; }
        .jz-vocab-head p { margin:2px 0 0; color:#8C777B; font-size:13px; }
        .jz-vocab-head img { margin-left:auto; width:72px; height:72px; }
        .jz-search { display:flex; align-items:center; gap:9px; padding:0 16px; min-height:48px; border:1px solid #F3E4DE; border-radius:999px; background:#fff; color:#9C8589; box-shadow:0 6px 16px rgba(138,85,90,.05); }
        .juzi-shell .jz-search input { flex:1; border:0 !important; box-shadow:none !important; background:transparent !important; padding:10px 0 !important; font-size:15px !important; outline:0 !important; }
        .jz-segment { display:flex; gap:8px; overflow-x:auto; padding:2px; }
        .jz-segment button { flex:1 0 auto; min-height:42px; padding:0 14px; border:0; border-radius:999px; background:#F6EFEC; color:#8C777B; font:600 13.5px 'Noto Sans Thai',sans-serif; cursor:pointer; white-space:nowrap; }
        .jz-segment button b { margin-left:3px; }
        .jz-segment button[aria-selected="true"] { background:#FFE3E8; color:#E04166; font-weight:800; }
        .jz-segment button[aria-selected="true"] b { color:#E04166; }
        .jz-vocab-tools { display:flex; gap:8px; flex-wrap:wrap; }
        .jz-vocab-tools button,.juzi-shell .jz-vocab-tools select { min-height:36px; padding:0 13px !important; border:1px solid #F0DFD9 !important; border-radius:999px !important; background:#fff !important; color:#6F5B60 !important; font-size:12.5px !important; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:6px; }
        .jz-vocab-tools button[aria-pressed="true"] { background:#FFF0F2 !important; color:#E04166 !important; border-color:#F7B8C3 !important; }
        .jz-vocab-list { border:1px solid #F3E4DE; border-radius:24px; background:#fff; overflow:hidden; box-shadow:0 8px 22px rgba(138,85,90,.06); }
        .jz-vocab-list > div { border-bottom:1px solid #F5ECE8 !important; }
        .jz-vocab-list > div:last-child { border-bottom:0 !important; }
        .jz-vocab-row { display:flex; align-items:center; gap:12px; min-height:58px; padding:8px 16px; cursor:pointer; }
        .jz-vocab-row:hover { background:#FFF8F6; }
        .jz-vocab-row b { min-width:64px; color:#38262D; font:700 21px 'Noto Serif SC',serif; }
        .jz-vocab-thai { flex:1; min-width:0; color:#5E4A50; font-size:14.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .jz-due-chip { padding:3px 10px; border-radius:999px; background:#FFE3E8; color:#E04166; font-size:11.5px; font-weight:800; white-space:nowrap; }
        .jz-status { width:22px; height:22px; border-radius:50%; display:grid; place-items:center; font-size:15px; }
        .jz-status-ok { background:#5DBB72; color:#fff; }
        .jz-status-new { color:#B9AAA6; }
        .jz-vocab-chev { color:#C8B8B4; transition:transform .2s; flex:0 0 auto; }
        .jz-vocab-detail { margin:0 12px 14px; padding:16px; border:1px solid #F3E4DE; border-radius:20px; background:#FFF8F5; display:flex; flex-direction:column; gap:10px; }
        .jz-vd-head { display:flex; align-items:center; gap:12px; flex-wrap:wrap; }
        .jz-vd-head b { color:#38262D; font:700 34px/1.1 'Noto Serif SC',serif; }
        .jz-vd-head span { color:#3A2630; font-size:17px; font-weight:600; }
        .jz-vd-head .jz-sheet-speak { width:34px; height:34px; }
        .jz-vd-thai { color:#4A383E; font-size:15px; }
        .jz-vd-example { display:flex; flex-direction:column; align-items:flex-start; gap:2px; padding:11px 14px; border:1px solid #F2E8E3; border-left:4px solid #F7B8C3; border-radius:14px; background:#fff; text-align:left; cursor:pointer; }
        .jz-vd-example b { color:#38262D; font:700 17px 'Noto Serif SC',serif; }
        .jz-vd-example small { color:#7A666B; font-size:12.5px; }
        .jz-vd-meta { color:#8C777B; font-size:12px; }
        .jz-vd-actions { display:flex; flex-wrap:wrap; gap:7px; }
        .jz-vd-actions button { display:inline-flex; align-items:center; gap:6px; min-height:38px; padding:0 14px; border:1px solid #F0DFD9; border-radius:999px; background:#fff; color:#5E4A50; font:600 13px 'Noto Sans Thai',sans-serif; cursor:pointer; }
        .jz-vd-actions .jz-vd-primary { border:0; color:#fff; background:linear-gradient(105deg,#F34F73,#F77D8C); }
        .jz-vd-actions .jz-vd-danger { color:#B0566C; }
        .jz-link { border:0; background:none; padding:0; color:#E04166; text-decoration:underline; cursor:pointer; font-size:12px; }
        .jz-vd-breakdown { padding-top:6px; border-top:1px dashed #EAD7D2; }
        /* JZ practice + me */
        .juzi-shell > .juzi-header { display:none !important; }
        .jz-practice { display:flex; flex-direction:column; gap:14px; margin:6px 0 20px !important; }
        .jz-practice > div.jz-flash-nav, .jz-practice > div.jz-flash-actions { border:0 !important; box-shadow:none !important; background:transparent !important; }
        .jz-practice > div.jz-practice-tabs { border:0 !important; border-radius:999px !important; background:#fff !important; }
        .jz-practice > div.jz-flash { border:1px solid #F3E4DE !important; border-radius:28px !important; background:linear-gradient(180deg,#FFFFFF,#FFF7F3) !important; box-shadow:0 12px 28px rgba(138,85,90,.10) !important; }
        .jz-practice .juzi-practice-empty, .jz-practice > div[style] { background:#fff !important; border:1px solid #F3E4DE !important; border-radius:24px !important; box-shadow:0 8px 22px rgba(138,85,90,.06) !important; }
        .jz-page-head { position:relative; display:flex; align-items:center; gap:12px; padding:6px 4px; }
        .jz-page-head > span { font-size:34px; }
        .jz-page-head h2 { margin:0; color:#38262D; font:700 22px 'Mali','Noto Sans Thai',sans-serif !important; }
        .jz-page-head p { margin:2px 0 0; color:#8C777B; font-size:13px; }
        .jz-page-head i { margin-left:auto; color:#F2C46B; font-size:26px; font-style:normal; }
        .jz-practice-tabs { background:#fff; border-radius:999px; padding:5px !important; box-shadow:0 6px 16px rgba(138,85,90,.06); }
        .jz-practice-tabs button { background:transparent; }
        .jz-flash { position:relative; min-height:250px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px; padding:28px 20px; border:1px solid #F3E4DE; border-radius:28px; background:linear-gradient(180deg,#FFFFFF,#FFF7F3); box-shadow:0 12px 28px rgba(138,85,90,.10); cursor:pointer; text-align:center; }
        .jz-flash b { color:#38262D; font:700 64px/1.1 'Noto Serif SC',serif; }
        .jz-flash-pinyin { color:#3A2630; font-size:20px; }
        .jz-flash-thai { color:#5E4A50; font-size:17px; }
        .jz-flash-hint { color:#A08A8D; font-size:13px; }
        .jz-flash-sprout { position:absolute; top:16px; right:18px; width:42px; height:42px; display:grid; place-items:center; border-radius:50%; background:#FFF0E6; font-size:20px; }
        .jz-flash-speak { position:absolute; bottom:14px; right:16px; width:38px; height:38px; border:0; border-radius:50%; display:grid; place-items:center; color:#F04E72; background:#FFE8EC; cursor:pointer; }
        .jz-flash-nav { display:flex; align-items:center; justify-content:center; gap:22px; }
        .jz-round-btn { width:44px; height:44px; border:1px solid #F3E4DE; border-radius:50%; display:grid; place-items:center; background:#fff; color:#5E4A50; cursor:pointer; }
        .jz-flash-count { display:inline-flex; align-items:center; gap:10px; color:#38262D; font-weight:700; }
        .jz-flash-count i { width:9px; height:9px; border-radius:50%; } .jz-flash-count .dot-a { background:#FFD2A8; } .jz-flash-count .dot-b { background:#F77D8C; }
        .jz-flash-actions { display:grid; grid-template-columns:1fr 1.6fr; gap:10px; }
        .jz-flash-actions .jz-save-all, .jz-flash-actions .jz-sheet-secondary { min-height:54px; }
        .jz-me { margin:6px 0 20px !important; }
        .jz-profile { display:flex; align-items:center; gap:14px; padding:4px; flex-wrap:wrap; }
        .jz-avatar { width:76px; height:76px; border-radius:50%; display:grid; place-items:center; background:radial-gradient(circle at 50% 40%,#FFF,#FFE3E3); box-shadow:0 6px 16px rgba(243,111,128,.18); overflow:hidden; }
        .jz-avatar img { width:84%; height:84%; object-fit:contain; }
        .jz-profile h2 { margin:0; color:#38262D; font:700 22px 'Mali','Noto Sans Thai',sans-serif !important; }
        .jz-profile p { margin:2px 0 0; color:#8C777B; font-size:13px; }
        .jz-sync { margin-left:auto; display:inline-flex; align-items:center; gap:5px; padding:5px 10px; border:1px solid #F3E4DE; border-radius:999px; background:#fff; color:#8C777B; font-size:11px; }
        .jz-sync-online { color:#3D7655; }
        .jz-stats { display:grid; grid-template-columns:repeat(3,1fr); border:1px solid #F3E4DE; border-radius:24px; background:#fff; box-shadow:0 8px 22px rgba(138,85,90,.06); overflow:hidden; }
        .jz-stats > div { display:flex; flex-direction:column; align-items:center; gap:3px; padding:16px 6px; text-align:center; }
        .jz-stats > div + div { border-left:1px solid #F5ECE8; }
        .jz-stats span { font-size:24px; }
        .jz-stats small { color:#8C777B; font-size:11.5px; }
        .jz-stats b { color:#38262D; font-size:22px; font-weight:800; }
        .jz-stats em { font-style:normal; font-size:12px; font-weight:600; color:#5E4A50; }
        .jz-path-card { padding:16px 16px 14px; border:1px solid #F3E4DE; border-radius:24px; background:linear-gradient(180deg,#FFFFFF 0%,#FFF4EE 55%,#EAF4E4 100%); box-shadow:0 8px 22px rgba(138,85,90,.06); }
        .jz-path-head { display:flex; align-items:center; justify-content:space-between; }
        .jz-path-head h3 { margin:0; color:#38262D; font:700 17px 'Mali','Noto Sans Thai',sans-serif !important; }
        .jz-path-head span { color:#E04166; font-weight:800; font-size:13px; }
        .jz-path { position:relative; display:flex; justify-content:space-between; align-items:flex-start; height:110px; margin-top:6px; padding:0 4px; }
        .jz-path::before { content:""; position:absolute; left:6%; right:6%; top:52px; border-top:3px dashed #EBC9C3; border-radius:50%; }
        .jz-path-stop { position:relative; display:flex; flex-direction:column; align-items:center; gap:4px; margin-top:var(--y); filter:grayscale(.9); opacity:.55; }
        .jz-path-stop.is-reached { filter:none; opacity:1; }
        .jz-path-stop.is-current { filter:none; opacity:1; animation:juzi-panda-float 3s ease-in-out infinite; }
        .jz-flag { font-size:26px; }
        .jz-path-stop small { color:#5E4A50; font-size:11.5px; font-weight:700; white-space:nowrap; }
        .jz-path-note { margin:4px 2px 0; color:#7A666B; font-size:12.5px; }
        .jz-remind { display:flex; align-items:center; gap:12px; padding:14px 16px; border:1px solid #F3E4DE; border-radius:22px; background:#FFF6F1; }
        .jz-remind > span { font-size:28px; }
        .jz-remind div { flex:1; min-width:0; display:flex; flex-direction:column; }
        .jz-remind b { color:#38262D; font-size:14px; }
        .jz-remind small { color:#8C777B; font-size:12.5px; }
        .jz-remind button { flex:0 0 auto; min-height:40px; padding:0 18px; border:0; border-radius:999px; color:#fff; background:linear-gradient(105deg,#F34F73,#F77D8C); font:700 14px 'Mali','Noto Sans Thai',sans-serif; cursor:pointer; }
        .jz-me section:has(.juzi-milestone-road), .jz-me .juzi-progress-bottom > .juzi-progress-panel:first-child { display:none !important; }
        .jz-me .juzi-progress-kicker, .jz-me .juzi-progress-eyebrow { display:none !important; }
        .jz-practice > div[style] button { border-radius:999px !important; }
        @media(prefers-reduced-motion:reduce) { .jz-path-stop.is-current { animation:none !important; } }
        /* JZ character breakdown */
        .jz-bd { display:flex; flex-direction:column; gap:10px; margin-top:10px; }
        .jz-bd-char { padding:12px 14px; border:1px solid #F3E4DE; border-radius:18px; background:#fff; }
        .jz-bd-head { display:flex; align-items:baseline; gap:9px; flex-wrap:wrap; }
        .jz-bd-head b { color:#38262D; font:700 28px 'Noto Serif SC',serif; }
        .jz-bd-head span { color:#E04166; font-size:14px; font-weight:700; }
        .jz-bd-head small { color:#5E4A50; font-size:13px; }
        .jz-bd-label { margin:9px 0 5px; color:#8C777B; font-size:11.5px; font-weight:700; }
        .jz-bd-row { display:flex; flex-wrap:wrap; gap:6px; }
        .jz-bd-chip { display:inline-flex; align-items:baseline; gap:5px; flex-wrap:wrap; padding:6px 11px; border-radius:14px; background:#FFF5F1; border:1px solid #F7E2DA; color:#7A666B; font-size:12px; }
        .jz-bd-chip b { color:#38262D; font:700 17px 'Noto Serif SC',serif; }
        .jz-bd-related { background:#F6F3FB; border-color:#ECE6F5; }
        .jz-bd-related small { flex-basis:100%; color:#8C777B; font-size:11px; }
        /* JZ daily mission, celebration, HSK progress, share */
        .jz-home > .jz-mission { padding:16px 16px 14px !important; margin:0 2px; border:1px solid #F3E4DE !important; border-radius:26px !important; background:linear-gradient(160deg,#FFFFFF,#FFF5F0) !important; box-shadow:0 10px 24px rgba(138,85,90,.08) !important; }
        .jz-home > .jz-mission.is-done { background:linear-gradient(160deg,#FFF8E8,#FFEFF2) !important; }
        .jz-mission-head { display:flex; align-items:center; gap:12px; }
        .jz-mission-head > div { flex:1; min-width:0; display:flex; flex-direction:column; }
        .jz-mission-head strong { color:#38262D; font:700 16px 'Mali','Noto Sans Thai',sans-serif; }
        .jz-mission-head small { color:#8C777B; font-size:12.5px; }
        .jz-mission-head img { width:58px; height:58px; }
        .jz-ring { width:54px; height:54px; flex:0 0 auto; border-radius:50%; display:grid; place-items:center; background:conic-gradient(#F04E72 var(--p), #F8E1E5 0); }
        .jz-ring b { width:42px; height:42px; border-radius:50%; display:grid; place-items:center; background:#fff; color:#38262D; font-size:13px; }
        .jz-mission-list { list-style:none; margin:12px 0 0; padding:0; display:flex; flex-direction:column; gap:7px; }
        .jz-mission-list button { width:100%; display:flex; align-items:center; gap:10px; min-height:46px; padding:6px 12px; border:1px solid #F5E8E3; border-radius:16px; background:#fff; cursor:pointer; text-align:left; }
        .jz-mission-list button:disabled { cursor:default; background:#FBF7F5; }
        .jz-check { width:28px; height:28px; flex:0 0 auto; border-radius:50%; display:grid; place-items:center; background:#FFF0E6; font-size:14px; }
        .jz-check.is-on { background:#5DBB72; color:#fff; font-weight:800; }
        .jz-mission-label { flex:1; color:#4A383E; font-size:14px; }
        .jz-mission-list button:disabled .jz-mission-label { color:#A08A8D; text-decoration:line-through; }
        .jz-mission-count { color:#8C777B; font-size:12.5px; font-weight:700; }
        .jz-mission-cta { width:100%; margin-top:11px; min-height:50px !important; font-size:15.5px !important; }
        .jz-celebrate { position:fixed; inset:0; z-index:2000; display:grid; place-items:center; padding:20px; background:rgba(70,40,48,.42); }
        .jz-celebrate-card { position:relative; z-index:2; width:min(100%,340px); padding:22px 20px 18px; border-radius:30px; background:#FFFDFB; text-align:center; box-shadow:0 18px 50px rgba(90,50,58,.25); animation:jz-pop .35s cubic-bezier(.2,.9,.3,1.3); }
        .jz-celebrate-card img { width:150px; height:150px; margin-top:-70px; filter:drop-shadow(0 10px 14px rgba(105,65,59,.18)); }
        .jz-celebrate-card h3 { margin:6px 0 4px; color:#38262D; font:700 20px 'Mali','Noto Sans Thai',sans-serif !important; }
        .jz-celebrate-card p { margin:0 0 14px; color:#8C777B; font-size:14px; }
        .jz-celebrate-actions { display:grid; grid-template-columns:1fr 1.4fr; gap:9px; }
        .jz-celebrate-actions button { min-height:48px; }
        @keyframes jz-pop { from { transform:scale(.7); opacity:0 } to { transform:scale(1); opacity:1 } }
        .jz-confetti { position:absolute; inset:0; overflow:hidden; pointer-events:none; }
        .jz-confetti i { position:absolute; top:-20px; left:var(--x); width:9px; height:14px; border-radius:2px; background:var(--c); animation:jz-fall 2.6s ease-in var(--d) forwards; }
        @keyframes jz-fall { to { transform:translateY(110vh) rotate(540deg); } }
        .jz-rest-note { padding:10px 14px; border-radius:16px; background:#EEF6FB; color:#4F7C96; font-size:13px; }
        .jz-hsk-card { padding:16px; border:1px solid #F3E4DE; border-radius:24px; background:#fff; box-shadow:0 8px 22px rgba(138,85,90,.06); display:flex; flex-direction:column; gap:9px; }
        .jz-hsk-card .jz-path-head span { color:#8C777B; font-weight:600; font-size:12px; }
        .jz-hsk-row { display:grid; grid-template-columns:56px 1fr 72px; align-items:center; gap:10px; }
        .jz-hsk-row b { color:#38262D; font-size:13px; }
        .jz-hsk-row small { color:#8C777B; font-size:12px; text-align:right; }
        .jz-hsk-bar { height:9px; border-radius:99px; background:#F8E8EB; overflow:hidden; }
        .jz-hsk-bar i { display:block; height:100%; border-radius:99px; background:linear-gradient(90deg,#F77D8C,#F7B267); min-width:2px; }
        .jz-share-btn { min-height:50px; border:1.5px solid #F7B8C3; border-radius:999px; background:#FFF5F6; color:#E04166; font:700 15px 'Mali','Noto Sans Thai',sans-serif; cursor:pointer; }
        @media(prefers-reduced-motion:reduce) { .jz-confetti i, .jz-celebrate-card { animation:none !important; } .jz-confetti { display:none; } }
        /* JZ pinyin picker */
        .jz-pinyin-list { display:flex; flex-wrap:wrap; gap:7px; width:100%; }
        .jz-pinyin-list:empty { display:none; }
        .juzi-pinyin-inline .jz-pinyin-list button { position:relative; display:inline-flex; align-items:center; gap:6px; padding:7px 12px 7px 9px; border:1.5px solid #F1D9D8; border-radius:14px; background:#fff; color:#38262D; font:20px 'Noto Serif SC',serif; cursor:pointer; }
        .juzi-pinyin-inline .jz-pinyin-list button small { width:18px; height:18px; border-radius:50%; display:grid; place-items:center; background:#F6EFEC; color:#8C777B; font:700 10.5px 'Noto Sans Thai',sans-serif; }
        .juzi-pinyin-inline .jz-pinyin-list button.is-sel { border-color:#F04E72; background:#FFF0F2; box-shadow:0 0 0 3px rgba(240,78,114,.12); }
        .juzi-pinyin-inline .jz-pinyin-list button.is-sel small { background:#F04E72; color:#fff; }
        .jz-pinyin-note { color:#8C777B; font-size:12px; }
        .jz-pinyin-hint { width:100%; color:#A08A8D; font-size:11px; }
        @media (hover:none) { .jz-pinyin-hint { display:none; } }
        /* JZ session summary + embedded listening */
        .jz-summary { display:flex; flex-direction:column; gap:12px; align-items:stretch; padding:22px 18px 18px; border:1px solid #F3E4DE; border-radius:28px; background:linear-gradient(180deg,#FFFFFF,#FFF5F0); box-shadow:0 12px 28px rgba(138,85,90,.10); text-align:center; }
        .jz-summary img { width:140px; height:140px; align-self:center; }
        .jz-summary h3 { margin:0; color:#38262D; font:700 21px 'Mali','Noto Sans Thai',sans-serif !important; }
        .jz-summary-stats { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; }
        .jz-summary-stats div { padding:12px 4px; border-radius:18px; background:#fff; border:1px solid #F5E8E3; display:flex; flex-direction:column; }
        .jz-summary-stats b { color:#38262D; font-size:24px; }
        .jz-summary-stats small { color:#8C777B; font-size:12px; }
        .jz-summary .jz-save-all, .jz-summary .jz-sheet-secondary { min-height:52px; }
        .jz-listen-embed > main > div { max-width:none !important; }
        .jz-practice > div.jz-listen-embed { border:0 !important; background:transparent !important; box-shadow:none !important; padding:0 !important; }
        /* JZ onboarding */
        .jz-onboard { position:fixed; inset:0; z-index:2500; overflow-y:auto; padding:22px 18px max(24px,env(safe-area-inset-bottom)); background:linear-gradient(170deg,#FFF0E6 0%,#FCE6E7 50%,#FFF8F2 100%); }
        .jz-onboard-dots { display:flex; justify-content:center; gap:7px; margin-bottom:8px; }
        .jz-onboard-dots i { width:8px; height:8px; border-radius:99px; background:#F3D2D8; transition:width .2s; }
        .jz-onboard-dots i.is-on { width:24px; background:#F04E72; }
        .jz-onboard-step { max-width:420px; margin:0 auto; display:flex; flex-direction:column; align-items:stretch; gap:12px; text-align:center; animation:jz-pop .35s ease; }
        .jz-onboard-step img { width:190px; height:190px; align-self:center; filter:drop-shadow(0 10px 14px rgba(105,65,59,.16)); }
        .jz-onboard-step img.is-small { width:130px; height:130px; }
        .jz-onboard-step h2 { margin:0; color:#38262D; font:700 24px 'Mali','Noto Sans Thai',sans-serif; }
        .jz-onboard-step > p { margin:0; color:#7A666B; font-size:14.5px; }
        .jz-onboard-points { list-style:none; margin:6px 0; padding:0; display:flex; flex-direction:column; gap:9px; text-align:left; }
        .jz-onboard-points li { display:flex; gap:12px; align-items:center; padding:12px 14px; border-radius:20px; background:rgba(255,255,255,.85); border:1px solid #F5E2DC; }
        .jz-onboard-points span { font-size:24px; }
        .jz-onboard-points div { display:flex; flex-direction:column; }
        .jz-onboard-points b { color:#38262D; font-size:15px; }
        .jz-onboard-points small { color:#8C777B; font-size:12.5px; }
        .jz-goal-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin:4px 0 6px; }
        .jz-goal-grid button { display:flex; flex-direction:column; align-items:center; gap:3px; padding:16px 8px; border:1.5px solid #F3E4DE; border-radius:22px; background:#fff; cursor:pointer; }
        .jz-goal-grid button span { font-size:28px; }
        .jz-goal-grid button b { color:#38262D; font-size:14px; }
        .jz-goal-grid button small { color:#8C777B; font-size:11.5px; }
        .jz-goal-grid button.is-on { border-color:#F04E72; background:#FFF0F2; box-shadow:0 0 0 4px rgba(240,78,114,.12); }
        .jz-onboard-sentence { display:flex; flex-direction:column; gap:4px; padding:18px; border-radius:24px; background:#fff; border:1px solid #F3E4DE; }
        .jz-onboard-sentence b { color:#38262D; font:700 28px 'Noto Serif SC',serif; }
        .jz-onboard-sentence small { color:#7A666B; font-size:14px; }
        .jz-onboard .jz-save-all { min-height:54px; }
        .jz-onboard-back { border:0; background:none; color:#8C777B; font-size:14px; padding:8px; cursor:pointer; }
        /* JZ settings */
        .jz-settings { display:flex; flex-direction:column; gap:12px; margin:6px 0 20px; }
        .jz-set-card { padding:16px; border:1px solid #F3E4DE; border-radius:24px; background:#fff; box-shadow:0 8px 22px rgba(138,85,90,.06); display:flex; flex-direction:column; gap:10px; }
        .jz-set-card h3 { margin:0; color:#38262D; font:700 15.5px 'Mali','Noto Sans Thai',sans-serif !important; }
        .jz-set-card p { margin:0; color:#8C777B; font-size:12.5px; line-height:1.6; }
        .jz-set-card .jz-segment button[aria-selected="true"] { background:#FFE3E8; color:#E04166; font-weight:800; }
        .jz-set-card .jz-goal-grid button { padding:12px 6px; }
        .jz-set-link { align-self:flex-start; border:0; background:none; padding:2px 0; color:#E04166; font-weight:700; font-size:13px; cursor:pointer; }
        .jz-set-row { display:flex; justify-content:space-between; align-items:center; min-height:48px; padding:0 14px; border:1px solid #F5E8E3; border-radius:16px; background:#FFFBF9; color:#4A383E; font-size:14px; cursor:pointer; text-align:left; }
        .jz-set-row span { color:#C8B8B4; font-size:18px; }
        .jz-set-row.is-danger { color:#C2415D; }
        .jz-gear { margin-left:auto; width:40px; height:40px; border:1px solid #F3E4DE; border-radius:50%; background:#fff; font-size:18px; cursor:pointer; }
        .jz-profile .jz-sync { margin-left:0; }
        .juzi-wordmark img { display:block; height:40px; width:auto; }
        .jz-hero-logo img { display:block; height:34px; width:auto; }
        .jz-onboard-step img.is-hero { width:min(250px,64vw); height:auto; margin:-6px auto 2px; filter:drop-shadow(0 10px 18px rgba(200,70,100,.18)); }
        .jz-onboard-step img.jz-onboard-brand { display:block; height:30px; filter:none; width:auto; margin:0 auto 4px; }
        `}</style>

      <div className="juzi-shell" style={{ maxWidth: "1120px", margin: "0 auto", padding: "clamp(16px, 3.5vw, 32px) clamp(12px, 3vw, 24px) 64px" }}>
        {/* Header */}
        <div className="juzi-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
          <div className="juzi-brand-lockup">
            <h1 className="juzi-wordmark"><img src="/ahayo-wordmark.svg" alt="Ahayo" /></h1>
            <p className="juzi-brand-tagline">พื้นที่เรียนภาษาจีนของคุณ</p>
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
          <div className="jz-vocab">
            <header className="jz-vocab-head">
              <span className="jz-vocab-box" aria-hidden="true">📦</span>
              <div><h2>กล่องคำของฉัน</h2><p>คำศัพท์ที่คุณเคยเจอ</p></div>
              <img src="/mascot/juju-learn-sm.webp" alt="" aria-hidden="true" />
            </header>
            {!savedLoaded ? (
              <div style={{ fontSize: "13.5px", color: C.inkSoft, padding: "8px 6px" }}>กำลังโหลด…</div>
            ) : savedWords.length === 0 ? (
              <div className="jz-card" style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "13.5px", color: C.inkSoft }}>
                <JuziMascot pose="learn" size={64} />
                <span>ยังไม่มีคำศัพท์ที่บันทึกไว้ — แกะประโยคแล้วกดบันทึกคำที่อยากจำ</span>
              </div>
            ) : (
              <>
                <label className="jz-search">
                  <Search size={17} aria-hidden="true" />
                  <input value={wordSearch} onChange={(e) => setWordSearch(e.target.value)} placeholder="ค้นหาคำศัพท์…" aria-label="ค้นหาคำศัพท์ พินอิน หรือความหมาย" />
                </label>
                <div className="jz-segment" role="tablist" aria-label="กรองคำศัพท์">
                  {[["all", "ทั้งหมด", savedWords.length], ["learned", "เรียนแล้ว", learnedCount], ["new", "ยังไม่ทบทวน", savedWords.length - learnedCount]].map(([id, label, n]) => (
                    <button key={id} type="button" role="tab" aria-selected={vocabFilter === id} onClick={() => setVocabFilter(id)}>{label} <b>{n}</b></button>
                  ))}
                </div>
                <div className="jz-vocab-tools">
                  <button type="button" onClick={() => startFlashcards(false)}><GraduationCap size={15} /> แฟลชการ์ด</button>
                  <button type="button" aria-pressed={hideMeaning} onClick={() => setHideMeaning((h) => !h)}>{hideMeaning ? "แสดงคำแปล" : "ซ่อนคำแปล"}</button>
                  <select value={hskFilter} onChange={(e) => setHskFilter(e.target.value)} aria-label="กรองตามระดับ HSK">
                    <option value="all">ทุกระดับ</option>
                    {[1,2,3,4,5,6].map((n) => <option key={n} value={String(n)}>HSK {n}</option>)}
                    <option value="unknown">ไม่ระบุ HSK</option>
                  </select>
                </div>
                <div className="jz-vocab-list">
                  {filteredSavedWords.length === 0 && <div style={{ padding: "18px", textAlign: "center", color: C.inkSoft, fontSize: "13px" }}>ไม่พบคำที่ตรงกับตัวกรอง</div>}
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
                          className="jz-vocab-row"
                          role="button"
                          tabIndex={0}
                          aria-expanded={open}
                          onClick={() => toggleExpand(w)}
                          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleExpand(w); } }}
                        >
                          <b lang="zh">{w.hanzi}</b>
                          <span className="jz-vocab-thai">{covered ? "แตะเพื่อดูคำแปล" : w.thai}</span>
                          {isDue(w) ? <span className="jz-due-chip">ควรทบทวน</span>
                            : (w.reviewCount || 0) > 0 ? <span className="jz-status jz-status-ok" aria-label="เรียนแล้ว"><Check size={13} strokeWidth={3} /></span>
                            : <span className="jz-status jz-status-new" aria-label="ยังไม่ทบทวน">◷</span>}
                          <ChevronRight size={16} className="jz-vocab-chev" style={{ transform: open ? "rotate(90deg)" : "none" }} />
                        </div>

                        {open && (
                          <div className="jz-vocab-detail" onClick={(e) => e.stopPropagation()}>
                            <div className="jz-vd-head">
                              <b lang="zh">{w.hanzi}</b>
                              <span>{w.pinyin}</span>
                              <button type="button" className="jz-sheet-speak" onClick={() => speakChinese(w.hanzi)} aria-label="ฟังเสียง"><Volume2 size={16}/></button>
                            </div>
                            <div className="jz-vd-thai">{w.thai}</div>
                            <div className="jz-sheet-tags">
                              {w.pos && <span className="jz-pill jz-pill-peach">{w.pos}</span>}
                              {w.hsk && w.hsk !== "unknown" && <span className="jz-pill jz-pill-lilac">HSK {w.hsk}</span>}
                              {w.role && w.role !== "อื่นๆ" && <span className="jz-pill" style={{ color: JZ_ROLE_COLORS[w.role] }}>{w.role}</span>}
                            </div>
                            {ex?.hanzi && (
                              <button type="button" className="jz-vd-example" onClick={() => speakChinese(ex.hanzi)} aria-label="ฟังประโยคตัวอย่าง">
                                <b lang="zh">{ex.hanzi}</b>
                                {ex.pinyin && <small>{ex.pinyin}</small>}
                                {ex.thai && <small>{ex.thai}</small>}
                              </button>
                            )}
                            <div className="jz-vd-meta">บันทึกเมื่อ {w.savedAt || "-"} · ทบทวนแล้ว {w.reviewCount || 0} ครั้ง · {chip}</div>
                            <div className="jz-vd-actions">
                              <button type="button" className="jz-vd-primary" onClick={() => markReviewed(w)}><Check size={15}/> ทบทวนแล้ว</button>
                              <button type="button" onClick={() => { setInput(w.hanzi); setActiveTab("parse"); setShowSaved(false); }}><Scroll size={15}/> นำไปแกะประโยค</button>
                              {!bd && <button type="button" onClick={() => loadBreakdown(w)}><Puzzle size={15}/> แยกตัวอักษร</button>}
                              <button type="button" className="jz-vd-danger" onClick={() => { if (window.confirm(`ลบ "${w.hanzi}" ออกจากคำที่บันทึกไว้หรือไม่?`)) removeSaved(w); }}><X size={15}/> ลบ</button>
                            </div>
                            {bd?.status === "loading" && (
                              <div className="jz-vd-meta" style={{ display: "flex", alignItems: "center", gap: 7 }}><Loader2 size={14} style={{ animation: "spin 0.9s linear infinite" }} />กำลังแยกตัวอักษร…</div>
                            )}
                            {bd?.status === "error" && (
                              <div className="jz-vd-meta" style={{ color: "#C2415D" }}>แยกตัวอักษรไม่สำเร็จ <button type="button" className="jz-link" onClick={() => { setBreakdowns((prev) => { const next = { ...prev }; delete next[k]; return next; }); loadBreakdown(w); }}>ลองใหม่</button></div>
                            )}
                            {bd?.status === "done" && <div className="jz-vd-breakdown"><BreakdownView chars={bd.chars} /></div>}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* Tabs */}
        {celebrate && (
          <div className="jz-celebrate" role="dialog" aria-modal="true" aria-label="ภารกิจวันนี้สำเร็จ" onClick={() => setCelebrate(false)}>
            <div className="jz-confetti" aria-hidden="true">{Array.from({ length: 24 }).map((_, i) => <i key={i} style={{ "--x": `${(i * 37) % 100}%`, "--d": `${(i % 6) * 0.15}s`, "--c": ["#F36D80", "#F7B267", "#8FC8E8", "#9BD18F", "#C9A7EB"][i % 5] }} />)}</div>
            <div className="jz-celebrate-card" onClick={(e) => e.stopPropagation()}>
              <img src="/mascot/juju-success.webp" alt="" />
              <h3>เก่งมาก! ภารกิจวันนี้สำเร็จ 🎉</h3>
              <p>{currentStreak > 1 ? `เรียนต่อเนื่อง ${currentStreak} วันแล้ว` : "วันแรกของการเรียนต่อเนื่อง"}</p>
              <div className="jz-celebrate-actions">
                <button type="button" className="jz-sheet-secondary" onClick={() => setCelebrate(false)}>ปิด</button>
                <button type="button" className="jz-save-all" onClick={() => { setCelebrate(false); shareProgress(); }}>📸 แชร์</button>
              </div>
            </div>
          </div>
        )}

        <SpeechNotice />
        {showOnboard && <Onboarding today={todayDate} onDone={(g, first) => { setGoal(g); setShowOnboard(false); if (first) { setInput(first); setActiveTab("parse"); segment(first); } }} />}
        <nav className="juzi-tabs jz-tabbar" aria-label="เมนูหลัก">
          {[["home","หน้าแรก",false],["vocab","คำศัพท์",true],["quiz","ฝึก",false],["dashboard","ฉัน",false]].map(([id,label,saved]) => (
            <button key={id} type="button" onClick={() => {setActiveTab(id);setShowSaved(saved);}} aria-current={activeTab === id || (id === "home" && activeTab === "parse") || (id === "dashboard" && activeTab === "settings") ? "page" : undefined}>
              <TabIcon name={id} active={activeTab === id || (id === "home" && activeTab === "parse") || (id === "dashboard" && activeTab === "settings")} /><span>{label}</span>
            </button>
          ))}
        </nav>

        {activeTab === "home" && (
          <div className="juzi-home-v2 jz-home">
            <section className="jz-hero">
              <div className="jz-hero-logo"><img src="/ahayo-wordmark.svg" alt="Ahayo" /></div>
              <div className="jz-hero-bubble">สวัสดี!<br/>มาเรียนภาษาจีน<br/>กันเถอะ 😊</div>
              <img className="jz-hero-panda" src="/mascot/juju-learn.webp" alt="" draggable="false" />
              <h2 className="jz-hero-title">เริ่มต้นวันใหม่<br/>กับภาษาจีน</h2>
            </section>

            <form className="jz-compose" onSubmit={(e)=>{e.preventDefault();if(input.trim()&&!loading){setActiveTab("parse");segment(input);}}}>
              <PenLine size={18} className="jz-compose-icon" aria-hidden="true" />
              <input className="jz-compose-input" value={input} onChange={(e)=>setInput(e.target.value)} placeholder="พิมพ์ประโยค หรือคำที่อยากรู้..." lang="zh" spellCheck={false} aria-label="พิมพ์ประโยคภาษาจีน" />
              <button className="jz-compose-go" type="submit" disabled={!input.trim()||loading} aria-label="แกะประโยค">
                {loading ? <Loader2 size={18} style={{ animation: "spin 0.9s linear infinite" }} /> : <ArrowRight size={19} />}
              </button>
            </form>
            <div className="jz-compose-help">
              ไม่มีคีย์บอร์ดจีน? <button type="button" onClick={()=>setShowPinyinHelp(v=>!v)}>พิมพ์พินอินแทนได้</button>
            </div>
            {showPinyinHelp && <PinyinPicker value={pinyinInput} onChange={setPinyinInput} candidates={pinyinCandidates} loading={pinyinLoading} error={pinyinError} onPick={(v)=>{setInput((x)=>x+v);setPinyinInput("");}} onBackspaceEmpty={()=>setInput((x)=>Array.from(x).slice(0,-1).join(""))} />}

            <section className={"jz-mission" + (missionComplete ? " is-done" : "")} aria-label="ภารกิจวันนี้">
              <div className="jz-mission-head">
                <span className="jz-ring" style={{ "--p": `${(missionDone / missionTasks.length) * 100}%` }}><b>{missionDone}/{missionTasks.length}</b></span>
                <div>
                  <strong>{missionComplete ? "ภารกิจวันนี้สำเร็จแล้ว!" : "ภารกิจวันนี้ · 3 นาที"}</strong>
                  <small>{missionComplete ? "พรุ่งนี้มาต่อกันนะ จูจูรออยู่" : currentStreak > 0 ? `🔥 เรียนต่อเนื่อง ${currentStreak} วัน` : "ทำครบ 3 อย่าง เริ่มนับวันต่อเนื่อง"}</small>
                </div>
                <img src={missionComplete ? "/mascot/juju-success-sm.webp" : "/mascot/juju-cheer-sm.webp"} alt="" aria-hidden="true" />
              </div>
              <ul className="jz-mission-list">
                {missionTasks.map((t) => {
                  const done = t.value >= t.target;
                  return (
                    <li key={t.key}>
                      <button type="button" onClick={() => runMission(t)} disabled={done} aria-label={`${t.label} ${Math.min(t.value, t.target)} จาก ${t.target}`}>
                        <span className={"jz-check" + (done ? " is-on" : "")} aria-hidden="true">{done ? "✓" : t.icon}</span>
                        <span className="jz-mission-label">{t.label}</span>
                        <span className="jz-mission-count">{Math.min(t.value, t.target)}/{t.target}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {nextMission && <button type="button" className="jz-save-all jz-mission-cta" onClick={() => runMission(nextMission)}>{nextMission.cta} <ArrowRight size={17} /></button>}
            </section>

            <section className="jz-example">
              <div className="jz-example-head"><strong>ตัวอย่างประโยค</strong><span>ลองดูประโยคนี้สิ!</span></div>
              <div className="jz-example-card">
                <button type="button" className="jz-example-body" onClick={()=>{setInput(dailySentence.hanzi);setActiveTab("parse");segment(dailySentence.hanzi);}}>
                  <b lang="zh">{dailySentence.hanzi}</b>
                  <small>{dailySentence.pinyin}</small>
                  <small>{dailySentence.thai}</small>
                </button>
                <button type="button" className="jz-example-play" onClick={()=>{speakChinese(dailySentence.hanzi);bumpDaily("listening");}} aria-label="ฟังเสียงประโยค">▶</button>
              </div>
            </section>

            {dueWords.length>0
              ? <button className="jz-review-pill" type="button" onClick={()=>startFlashcards(true)}><span aria-hidden="true">↻</span> ทบทวน {dueWords.length} คำ</button>
              : savedWords.length>0 && <button className="jz-review-pill" type="button" onClick={()=>{setActiveTab("quiz");setShowSaved(false);}}><span aria-hidden="true">↻</span> ฝึกคำศัพท์ {savedWords.length} คำ</button>}
          </div>
        )}

        {activeTab === "parse" && (
          <div className="juzi-parse-view" style={{ marginTop: "20px" }}>
            <form className="jz-compose jz-parse-compose" onSubmit={(e)=>{e.preventDefault();if(input.trim()&&!loading)segment(input);}}>
              <button type="button" className="jz-icon-btn" onClick={()=>setActiveTab("home")} aria-label="กลับหน้าแรก"><ChevronLeft size={20}/></button>
              <input className="jz-compose-input" value={input} onChange={(e)=>setInput(e.target.value)} placeholder="พิมพ์ประโยคภาษาจีน…" lang="zh" spellCheck={false} aria-label="พิมพ์ประโยคภาษาจีน" />
              <button className="jz-compose-go" type="submit" disabled={!input.trim()||loading} aria-label="แกะประโยค">
                {loading ? <Loader2 size={18} style={{ animation: "spin 0.9s linear infinite" }} /> : <ArrowRight size={19} />}
              </button>
            </form>
            <div className="jz-compose-help">
              ไม่มีคีย์บอร์ดจีน? <button type="button" onClick={()=>setShowPinyinHelp(v=>!v)}>พิมพ์พินอินแทนได้</button>
            </div>
            {showPinyinHelp && <PinyinPicker value={pinyinInput} onChange={setPinyinInput} candidates={pinyinCandidates} loading={pinyinLoading} error={pinyinError} onPick={(v)=>{setInput((x)=>x+v);setPinyinInput("");}} onBackspaceEmpty={()=>setInput((x)=>Array.from(x).slice(0,-1).join(""))} />}

            {error && <p className="jz-error">{error}</p>}

            {words.length > 0 && (
              <div className="jz-result" style={{ opacity: revealed ? 1 : 0 }}>
                <div className="jz-result-top">
                  {hsk && hsk !== "unknown" && <span className="jz-hsk-chip">HSK {hsk}</span>}
                  <span style={{ flex: 1 }} />
                  <button type="button" className="jz-icon-btn" onClick={saveAllNewWords} disabled={!words.some((w) => !isSaved(w))} aria-label="บันทึกคำใหม่ทั้งหมด"><BookMarked size={19}/></button>
                  <button type="button" className="jz-icon-btn" onClick={() => { speakChinese(input.trim()); bumpDaily("listening"); }} aria-label="ฟังเสียงทั้งประโยค"><Volume2 size={19}/></button>
                </div>

                <div className="jz-sentence" lang="zh">
                  {words.map((w, i) => {
                    const color = JZ_ROLE_COLORS[w.role];
                    const punct = !/\p{Script=Han}/u.test(w.hanzi || "");
                    if (punct) return <span key={i} className="jz-sentence-punct">{w.hanzi}</span>;
                    return (
                      <button key={i} type="button" className="jz-sentence-word" onClick={() => openPreview(w)} aria-label={`${w.hanzi} ${w.pinyin || ""} ${w.thai || ""}`}>
                        <small>{w.pinyin}</small>
                        <b>{w.hanzi}</b>
                        <i style={{ background: color || "#E6D9D4" }} />
                      </button>
                    );
                  })}
                </div>

                <button type="button" className="jz-listen-pill" onClick={() => { speakChinese(input.trim()); bumpDaily("listening"); }}>
                  <span className="jz-wave" aria-hidden="true"><i/><i/><i/><i/><i/></span> ฟังประโยค
                </button>

                {rolesInSentence.length > 0 && (
                  <div className="jz-legend">
                    {rolesInSentence.map((r) => <span key={r}><i style={{ background: JZ_ROLE_COLORS[r] || "#ccc" }} />{r}</span>)}
                  </div>
                )}

                {translation && (
                  <section className="jz-card jz-meaning">
                    <div className="jz-card-title"><span aria-hidden="true">💡</span> ความหมาย <AiBadge /></div>
                    <p>{translation}</p>
                    <ReportIssue kind="sentence" sentence={input.trim()} shown={{ translation, words: words.map((w) => [w.hanzi, w.pinyin, w.thai]) }} />
                  </section>
                )}

                <div className="jz-subhead"><span aria-hidden="true">🌸</span> คำสำคัญในประโยค</div>
                <div className="jz-chip-grid">
                  {words.filter((w) => /\p{Script=Han}/u.test(w.hanzi || "")).map((w, i) => (
                    <button key={i} type="button" className={"jz-word-chip" + (isSaved(w) ? " is-saved" : "")} onClick={() => openPreview(w)}>
                      <b lang="zh">{w.hanzi}</b>
                      <small>{w.thai}</small>
                      {isSaved(w) && <Star size={11} className="jz-chip-star" fill="currentColor" />}
                    </button>
                  ))}
                </div>

                <button type="button" className="jz-save-all" onClick={saveAllNewWords} disabled={!words.some((w) => !isSaved(w))}>
                  <Star size={18} fill="#FFD66B" color="#FFD66B" />
                  {words.some((w) => !isSaved(w)) ? `บันทึกคำศัพท์ทั้งหมด (${words.filter((w) => !isSaved(w) && /\p{Script=Han}/u.test(w.hanzi || "")).length})` : "บันทึกคำในประโยคนี้ครบแล้ว"}
                  <span aria-hidden="true">✨</span>
                </button>

                {pattern && (
                  <section className="jz-card jz-pattern">
                    <div className="jz-card-title"><GitBranch size={15} /> โครงสร้างประโยค {patternTag && <span className="jz-tag">{patternTag}</span>} <AiBadge /></div>
                    <p>{pattern}</p>
                  </section>
                )}
              </div>
            )}

            {previewWord && (
              <div className="juzi-word-sheet-backdrop" onClick={closePreview} style={{ position: "fixed", inset: 0, zIndex: 1200, display: "flex", alignItems: "flex-end", justifyContent: "center", padding: "0", background: "rgba(19,39,38,.48)", backdropFilter: "blur(3px)" }}>
              <div className="juzi-word-studio" role="dialog" aria-modal="true" aria-label={`รายละเอียดคำศัพท์ ${previewWord.hanzi}`} onClick={(e) => e.stopPropagation()} style={{ position: "relative", width: "min(100%, 760px)", maxHeight: "88vh", overflowY: "auto", overscrollBehavior: "contain", borderRadius: "24px 24px 0 0", border: "1px solid #DCE7E2", background: "#FFFFFF", boxShadow: "0 -18px 60px rgba(24,57,51,.2)", paddingBottom: "max(18px, env(safe-area-inset-bottom))" }}>
                <div className="jz-sheet-grab" aria-hidden="true" />
                <button type="button" className="jz-sheet-close" onClick={closePreview} aria-label="ปิดรายละเอียดคำศัพท์"><X size={22}/></button>
                <div className="jz-sheet-body">
                <div className="jz-sheet-head">
                  <b lang="zh">{previewWord.hanzi}</b>
                  <span>{previewWord.pinyin}</span>
                  <button type="button" className="jz-sheet-speak" onClick={() => speakChinese(previewWord.hanzi)} aria-label="ฟังเสียงคำนี้"><Volume2 size={18}/></button>
                </div>
                <div className="jz-sheet-tags">
                  {previewWord.pos && <span className="jz-pill jz-pill-peach">{previewWord.pos}</span>}
                  {previewWord.role && previewWord.role !== "อื่นๆ" && <span className="jz-pill" style={{ color: JZ_ROLE_COLORS[previewWord.role] }}>{previewWord.role}</span>}
                  {previewWord.hskSource === "official" && previewWord.hsk !== "unknown" && <span className="jz-pill jz-pill-lilac" title="จากรายการคำศัพท์ HSK ทางการ">HSK {previewWord.hsk}{previewWord.hskNew ? ` · 3.0 ระดับ ${previewWord.hskNew}` : ""}</span>}
                </div>

                <section className="jz-card jz-sheet-card">
                  <div className="jz-card-title"><span aria-hidden="true">📖</span> ความหมาย <AiBadge /></div>
                  <p>{previewWord.thai}</p>
                  {previewWord.dictGloss && <p className="jz-dict" title="ความหมายจากพจนานุกรม CC-CEDICT">พจนานุกรม: {previewWord.dictGloss}</p>}
                </section>

                <CharacterCard
                  word={previewWord}
                  speak={speakChinese}
                  onOpenWord={(w) => openPreview({ hanzi: w.hanzi, pinyin: w.pinyin, thai: w.th || "ยังไม่มีคำแปลภาษาไทย ดูความหมายจากพจนานุกรมด้านล่าง", dictGloss: w.en, hsk: "unknown", hskSource: "none" })}
                />

                {previewWord.example?.hanzi && (
                  <section className="jz-card jz-sheet-card jz-sheet-example">
                    <div className="jz-card-title"><span aria-hidden="true">🌟</span> ตัวอย่างประโยค <AiBadge /></div>
                    <button type="button" className="jz-example-line" onClick={() => speakChinese(previewWord.example.hanzi)} aria-label="ฟังประโยคตัวอย่าง">
                      <b lang="zh">{previewWord.example.hanzi}</b>
                      {previewWord.example.pinyin && <small>{previewWord.example.pinyin}</small>}
                      {previewWord.example.thai && <small>{previewWord.example.thai}</small>}
                    </button>
                    <img className="jz-sheet-juju" src="/mascot/juju-listen-sm.webp" alt="" aria-hidden="true" />
                  </section>
                )}

                <button type="button" className="jz-save-all jz-sheet-save" onClick={() => toggleSave(previewWord)}>
                  <BookMarked size={18} /> {isSaved(previewWord) ? "บันทึกคำนี้แล้ว · แตะเพื่อเอาออก" : "บันทึกคำนี้"}
                </button>
                {!activeBreakdown && (
                  <button type="button" className="jz-sheet-secondary" onClick={() => loadBreakdown(previewWord)}>
                    <Puzzle size={17} /> แยกตัวอักษร
                  </button>
                )}
                <ReportIssue key={previewWord.hanzi} sentence={input.trim()} word={previewWord.hanzi} shown={{ hanzi: previewWord.hanzi, pinyin: previewWord.pinyin, aiPinyin: previewWord.aiPinyin, thai: previewWord.thai, example: previewWord.example }} />

                {activeBreakdown && (
                  <div className="jz-subhead" style={{ margin: "8px 2px 10px" }}><Puzzle size={15} /> ส่วนประกอบตัวอักษรของ「{previewWord.hanzi}」 <AiBadge /></div>
                )}
                {activeBreakdown?.status === "loading" && (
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
                          <div style={{ flexShrink: 0, width: "56px", textAlign: "center", background: "#FFF8F5", border: `1px solid ${C.cardEdge}`, borderRadius: "4px", padding: "8px 4px" }}>
                            <div style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "24px" }}>{c.hanzi}</div>
                            <div style={{ fontSize: "11.5px", color: "#E04166", marginTop: "2px" }}>{c.pinyin}</div>
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: "13.5px", color: C.ink, marginBottom: "8px" }}>{c.meaning}</div>
                            {(c.radical || c.strokeCount || c.memoryTip) && (
                              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: "8px", marginBottom: "10px" }}>
                                {c.radical && <div style={{ background: "#FFF8F5", borderRadius: "12px", padding: "10px" }}><div style={{ fontSize: "10px", color: "#8C777B", fontWeight: 800 }}>部首 · รากอักษร</div><div style={{ fontSize: "18px", color: "#38262D", marginTop: "3px" }}>{c.radical.hanzi || "—"}</div><div style={{ fontSize: "11px", color: C.inkSoft }}>{c.radical.meaning || "ไม่ระบุ"}</div></div>}
                                {c.strokeCount && <div style={{ background: "#FFF8F5", borderRadius: "12px", padding: "10px" }}><div style={{ fontSize: "10px", color: "#8C777B", fontWeight: 800 }}>จำนวนขีด</div><div style={{ fontSize: "18px", color: "#38262D", marginTop: "3px" }}>{c.strokeCount} ขีด</div></div>}
                              </div>
                            )}
                            {c.memoryTip && <div style={{ background: "#FFF5EC", border: "1px solid #F1E6D2", borderRadius: "12px", padding: "11px 13px", marginBottom: "10px" }}><div style={{ fontSize: "10px", color: "#C27A4E", fontWeight: 800, marginBottom: "4px" }}>เทคนิคช่วยจำ</div><div style={{ fontSize: "12.5px", color: "#6B5148", lineHeight: 1.7 }}>{c.memoryTip}</div></div>}
                            {Array.isArray(c.components) && c.components.length > 0 ? (
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                                {c.components.map((p, pi) => (
                                  <div key={pi} style={{ display: "flex", alignItems: "baseline", gap: "5px", background: "#FFF8F5", border: `1px solid ${C.cardEdge}`, borderRadius: "4px", padding: "4px 9px", fontSize: "12.5px" }}>
                                    <span style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "15px" }}>{p.hanzi}</span>
                                    <span style={{ color: "#C27A4E" }}>{p.pinyin}</span>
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
                                  style={{ display: "flex", flexDirection: "column", alignItems: "center", background: previewWord?.hanzi === rw.hanzi ? "#FFE8EC" : "#FFF8F5", border: `1px solid ${C.cardEdge}`, borderRadius: "4px", padding: "6px 10px", minWidth: "60px", cursor: "pointer", fontFamily: "inherit" }}
                                >
                                  <span style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "15px" }}>{rw.hanzi}</span>
                                  <span style={{ fontSize: "10px", color: "#E04166" }}>{rw.pinyin}</span>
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

            {!words.length && loading && (
              <div role="status" style={{ marginTop: "36px", textAlign: "center", color: C.inkSoft, fontSize: "13.5px", padding: "22px 0" }}>
                <JuziMascot pose="think" size={96} />
                <div style={{ marginTop: "6px" }}>จูจูกำลังช่วยดูประโยคนี้อยู่นะ…</div>
              </div>
            )}

            {!words.length && !loading && (
              <div style={{ marginTop: "36px", textAlign: "center", color: C.faint, fontSize: "13.5px", padding: "22px 0 28px", border: `1px dashed ${C.cardEdge}`, borderRadius: "4px" }}>
                <JuziMascot pose="learn" size={80} />
                <div style={{ marginTop: "4px" }}>พิมพ์ประโยคภาษาจีนด้านบนแล้วกด "แยกคำ" เพื่อเริ่มต้น</div>
              </div>
            )}
          </div>
        )}

        {activeTab === "settings" && (
          <div className="jz-settings">
            <header className="jz-page-head">
              <button type="button" className="jz-icon-btn" onClick={() => setActiveTab("dashboard")} aria-label="กลับ"><ChevronLeft size={20} /></button>
              <div><h2>ตั้งค่า</h2><p>ปรับแอปให้เหมาะกับการเรียนของคุณ</p></div>
            </header>

            <section className="jz-set-card">
              <h3>🔊 ความเร็วเสียงอ่าน</h3>
              <div className="jz-segment">
                {[[0.8, "ช้า"], [1, "ปกติ"], [1.2, "เร็ว"]].map(([f, label]) => (
                  <button key={f} type="button" aria-pressed={speechFactor === f} aria-selected={speechFactor === f} onClick={() => { setSpeechFactor(f); try { localStorage.setItem("parseit:speech-rate-factor", String(f)); } catch {} }}>{label}</button>
                ))}
              </div>
              <button type="button" className="jz-set-link" onClick={() => { speakChinese("你好，我是句句。"); setVoiceInfo(speechInfo()); }}>ลองฟังเสียง ▶</button>
              {voiceInfo && (
                <p>{!voiceInfo.supported ? "เบราว์เซอร์นี้ไม่รองรับการอ่านออกเสียง" : voiceInfo.chinese ? `เสียงที่ใช้: ${voiceInfo.chinese}` : voiceInfo.voices ? `ไม่พบเสียงภาษาจีนในเครื่อง (มีเสียงอื่น ${voiceInfo.voices} เสียง)` : "เครื่องยังโหลดรายการเสียงไม่เสร็จ ลองกดอีกครั้ง"}</p>
              )}
              <p>ถ้าไม่ได้ยินเสียง: เพิ่มเสียงเครื่อง ปิดโหมดเงียบ และตรวจว่าเครื่องมีเสียงภาษาจีน</p>
            </section>

            <section className="jz-set-card">
              <h3>🎯 เป้าหมายการเรียน</h3>
              <p>ใช้เลือกประโยคประจำวัน</p>
              <div className="jz-goal-grid">
                {GOALS.map((g) => (
                  <button key={g.id} type="button" aria-pressed={goal === g.id} className={goal === g.id ? "is-on" : ""} onClick={() => { setGoal(g.id); try { localStorage.setItem("parseit:goal", g.id); } catch {} }}>
                    <span aria-hidden="true">{g.icon}</span><b>{g.label}</b>
                  </button>
                ))}
              </div>
            </section>

            <section className="jz-set-card">
              <h3>⏱️ ภารกิจทบทวนต่อวัน</h3>
              <div className="jz-segment">
                {[5, 10, 15].map((n) => (
                  <button key={n} type="button" aria-selected={missionReviews === n} onClick={() => { setMissionReviews(n); try { localStorage.setItem("parseit:mission-reviews", String(n)); } catch {} }}>{n} คำ</button>
                ))}
              </div>
            </section>

            <AccountCard />

            <section className="jz-set-card">
              <h3>💾 ข้อมูลของฉัน</h3>
              <button type="button" className="jz-set-row" onClick={() => {
                const data = {};
                try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("parseit")) data[k] = localStorage.getItem(k); } } catch {}
                const blob = new Blob([JSON.stringify({ app: "juzi", exportedAt: new Date().toISOString(), data }, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `juzi-backup-${todayDate}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000);
              }}>สำรองข้อมูลเป็นไฟล์ <span>›</span></button>
              <button type="button" className="jz-set-row" onClick={() => setShowOnboard(true)}>ดูหน้าต้อนรับอีกครั้ง <span>›</span></button>
              <button type="button" className="jz-set-row is-danger" onClick={() => {
                if (!window.confirm("ล้างคำศัพท์และความคืบหน้าที่เก็บในเครื่องนี้ทั้งหมดหรือไม่? (แนะนำให้สำรองข้อมูลก่อน)")) return;
                try { Object.keys(localStorage).filter((k) => k.startsWith("parseit")).forEach((k) => localStorage.removeItem(k)); } catch {}
                window.location.replace("/");
              }}>ล้างข้อมูลในเครื่อง <span>›</span></button>
              {cloudEnabled && <p>ข้อมูลที่บันทึกออนไลน์จะไม่ถูกลบจากปุ่มนี้</p>}
            </section>

            <section className="jz-set-card">
              <h3>📚 แหล่งข้อมูล</h3>
              <p>รายการคำ HSK จาก complete-hsk-vocabulary (MIT) · ส่วนประกอบตัวอักษรจาก Make Me a Hanzi (LGPL) · ลำดับขีดจาก Hanzi Writer (MIT) และข้อมูลเส้นจากฟอนต์ Arphic (Arphic Public License) · ความหมายภาษาอังกฤษจาก CC-CEDICT (CC BY-SA 4.0) · พินอินจาก pinyin-pro (MIT) · คำแปลภาษาไทยและคำอธิบายบางส่วนสร้างโดย AI อาจคลาดเคลื่อนได้</p>
            </section>
          </div>
        )}

        {activeTab === "dashboard" && (
          <div className="juzi-progress-view jz-me" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <header className="jz-profile">
              <span className="jz-avatar"><img src="/mascot/juju-welcome-sm.webp" alt="" /></span>
              <div>
                <h2>นักเรียนจูจู</h2>
                <p>ก้าวเล็ก ๆ สู่ภาษาจีนที่ยิ่งใหญ่ 💕</p>
              </div>
              <button type="button" className="jz-gear" onClick={() => setActiveTab("settings")} aria-label="ตั้งค่า">⚙️</button>
              <span className={"jz-sync jz-sync-" + cloudStatus} title="สถานะการบันทึกข้อมูล">
                {cloudStatus === "online" ? <Cloud size={14} /> : <CloudOff size={14} />}
                {cloudStatus === "online" ? "บันทึกออนไลน์" : cloudStatus === "local" ? "เก็บในเครื่อง" : cloudStatus === "error" ? "ซิงก์มีปัญหา" : "กำลังเชื่อมต่อ"}
              </span>
            </header>

            <section className="jz-stats">
              <div><span aria-hidden="true">🔥</span><small>เรียนต่อเนื่อง</small><b>{currentStreak} <em>วัน</em></b></div>
              <div><span aria-hidden="true">⭐</span><small>คำศัพท์ทั้งหมด</small><b>{savedWords.length} <em>คำ</em></b></div>
              <div title="คำที่บันทึก ×10 + ครั้งที่ทบทวน ×5 + ประโยคที่แกะ ×5"><span aria-hidden="true">🏆</span><small>คะแนนรวม</small><b>{learningPoints} <em>แต้ม</em></b></div>
            </section>

            {streakInfo.restUsedRecently && <div className="jz-rest-note">🧊 ใช้วันพักไปแล้วในสัปดาห์นี้ วันต่อเนื่องยังไม่หาย</div>}

            <section className="jz-hsk-card">
              <div className="jz-path-head"><h3>คำศัพท์ HSK ของฉัน</h3><span>รายการทางการ</span></div>
              {HSK_TOTALS.map((total, i) => (
                <div key={i} className="jz-hsk-row">
                  <b>HSK {i + 1}</b>
                  <span className="jz-hsk-bar"><i style={{ width: `${Math.min(100, (hskKnown[i] / total) * 100)}%` }} /></span>
                  <small>{hskKnown[i]} / {total}</small>
                </div>
              ))}
            </section>

            <button type="button" className="jz-share-btn" onClick={shareProgress}>📸 แชร์ความก้าวหน้า</button>
            {shareState && <div className="jz-vd-meta" role="status" style={{ textAlign: "center", marginTop: -8 }}>{shareState}</div>}

            <section className="jz-path-card">
              <div className="jz-path-head"><h3>เส้นทางการเรียนของฉัน</h3><span>{journeyMilestones.filter((m) => savedWords.length >= m.target).length} / {journeyMilestones.length}</span></div>
              <div className="jz-path">
                {journeyMilestones.map((m, i) => {
                  const reached = savedWords.length >= m.target;
                  const current = !reached && (i === 0 || savedWords.length >= journeyMilestones[i - 1].target);
                  return (
                    <div key={m.target} className={"jz-path-stop" + (reached ? " is-reached" : "") + (current ? " is-current" : "")} style={{ "--y": `${[18, 4, 22, 6, 14][i] || 10}px` }}>
                      <span className="jz-flag" aria-hidden="true">{i === journeyMilestones.length - 1 ? "⛩️" : "🚩"}</span>
                      <small>{m.label}</small>
                    </div>
                  );
                })}
              </div>
              <p className="jz-path-note">{savedWords.length >= 100 ? "ครบทุกหมุดหมายแล้ว เก่งมาก!" : `อีก ${Math.max(0, nextMilestone.target - savedWords.length)} คำ ถึงหมุดหมาย "${nextMilestone.label}"`}</p>
            </section>

            {savedWords.length > 0 && (
              <section className="jz-remind">
                <span aria-hidden="true">📦</span>
                <div>
                  <b>{dueWords.length ? `มี ${dueWords.length} คำถึงเวลาทบทวนแล้ว` : "คำที่ถึงเวลาทบทวนอีกครั้ง"}</b>
                  <small>{dueWords.length ? "ทบทวนตอนนี้ช่วยให้จำได้นานขึ้น" : Number.isFinite(nextReviewDays) ? `อีก ${nextReviewDays} วัน` : "—"}</small>
                </div>
                <button type="button" onClick={() => dueWords.length ? startFlashcards(true) : (setActiveTab("quiz"), setShowSaved(false))}>{dueWords.length ? "ไปทบทวน" : "ฝึกต่อ"}</button>
              </section>
            )}

            <section className="juzi-progress-panel juzi-week-panel">
              <div className="juzi-progress-section-heading">
                <div><span className="juzi-progress-kicker">สัปดาห์นี้</span><h3>สัปดาห์นี้คุณเรียนรู้อะไรไปบ้าง · 本周学习</h3><p>วันที่มีการฝึกฝนในช่วง 7 วันที่ผ่านมา</p></div>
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
                <div><span className="juzi-progress-kicker">หมุดหมาย</span><h3>หมุดหมายของฉัน</h3><p>สะสมคำศัพท์ทีละขั้น แล้วปลดล็อกเป้าหมายถัดไป</p></div>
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
                  <div><span className="juzi-progress-kicker">ทบทวน</span><h3>คำที่ควรกลับไปทบทวน</h3><p>คำศัพท์ที่ถึงเวลานำกลับมาฝึกอีกครั้ง</p></div>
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
                <span className="juzi-progress-kicker">วันละนิด</span>
                <h3>ยังมีอะไรให้ค้นพบอีกนะ</h3>
                <p>ลองแยกประโยคใหม่เพื่อเพิ่มประสบการณ์อ่านภาษาจีนของคุณ</p>
                <div className="juzi-sentence-visual" aria-hidden="true"><span>我</span><span>喜</span><span>欢</span><span>学</span><span>习</span></div>
                <button onClick={() => setActiveTab("parse")} className="juzi-progress-action">ไปแกะประโยค <ArrowRight size={15} /></button>
              </div>
            </section>
          </div>
        )}

        {activeTab === "quiz" && (
          <div className="juzi-quiz-view jz-practice">
            <header className="jz-page-head">
              <span aria-hidden="true">🎮</span>
              <div><h2>ลองฝึกกันดู</h2><p>ทบทวนคำศัพท์ผ่านกิจกรรมสนุก ๆ</p></div>
              <i aria-hidden="true">✦</i>
            </header>
            <div className="jz-segment jz-practice-tabs" role="tablist" aria-label="รูปแบบการฝึก">
              <button type="button" role="tab" aria-selected={practiceMode === "flash"} onClick={() => { setPracticeMode("flash"); if (flashOrder.length !== savedWords.length) shuffleFlash(); }}>แฟลชการ์ด</button>
              <button type="button" role="tab" aria-selected={practiceMode === "quiz"} onClick={() => setPracticeMode("quiz")}>ควิซ</button>
              <button type="button" role="tab" aria-selected={practiceMode === "listen"} onClick={() => setPracticeMode("listen")}>ฟัง</button>
            </div>

            {practiceMode === "flash" && (savedWords.length === 0 ? (
              <div className="juzi-practice-empty">
                <JuziMascot pose="practice" size={112} />
                <h2>ยังไม่มีคำให้ฝึก</h2>
                <p>แกะประโยคแล้วบันทึกคำที่อยากจำ แล้วกลับมาฝึกด้วยแฟลชการ์ดได้เลย</p>
                <button type="button" onClick={()=>{setActiveTab("home");setShowSaved(false);}}>ไปแกะประโยค <ArrowRight size={16}/></button>
              </div>
            ) : flashDone ? (
              <section className="jz-summary">
                <img src={session.forgotten.length > session.remembered ? "/mascot/juju-cheer.webp" : "/mascot/juju-success.webp"} alt="" />
                <h3>{session.forgotten.length === 0 ? "จำได้ครบทุกคำ เก่งมาก!" : "จบรอบแล้ว!"}</h3>
                <div className="jz-summary-stats">
                  <div><b>{session.remembered}</b><small>จำได้</small></div>
                  <div><b>{session.forgotten.length}</b><small>ต้องทวนอีก</small></div>
                  <div><b>{dueWords.length}</b><small>รอทบทวน</small></div>
                </div>
                {session.forgotten.length > 0
                  ? <button type="button" className="jz-save-all" onClick={() => startFlashcards(false, session.forgotten)}>ทวนคำที่ยังจำไม่ได้ ({session.forgotten.length})</button>
                  : <button type="button" className="jz-save-all" onClick={shuffleFlash}>สุ่มชุดใหม่</button>}
                <button type="button" className="jz-sheet-secondary" onClick={() => { setActiveTab("home"); setShowSaved(false); }}>กลับหน้าแรก</button>
              </section>
            ) : !flashWord ? (
              <button type="button" className="jz-save-all" onClick={shuffleFlash}>เริ่มแฟลชการ์ด ({savedWords.length} คำ)</button>
            ) : (
              <>
                <div className="jz-flash" role="button" tabIndex={0} onClick={flipFlash} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flipFlash(); } }} aria-label={flashFlipped ? "ซ่อนคำตอบ" : "แตะเพื่อดูคำตอบ"}>
                  <span className="jz-flash-sprout" aria-hidden="true">🌱</span>
                  <b lang="zh">{flashWord.hanzi}</b>
                  {flashFlipped ? (
                    <>
                      <span className="jz-flash-pinyin">{flashWord.pinyin}</span>
                      <span className="jz-flash-thai">{flashWord.thai}</span>
                    </>
                  ) : <span className="jz-flash-hint">นึกคำแปลในใจ แล้วแตะเพื่อดูคำตอบ</span>}
                  <button type="button" className="jz-flash-speak" onClick={(e) => { e.stopPropagation(); speakChinese(flashWord.hanzi); }} aria-label="ฟังเสียง"><Volume2 size={17} /></button>
                </div>
                <div className="jz-flash-nav">
                  <button type="button" className="jz-round-btn" onClick={prevCard} aria-label="การ์ดก่อนหน้า"><ChevronLeft size={20} /></button>
                  <span className="jz-flash-count"><i className="dot-a" />{flashIdx + 1} / {flashOrder.length}<i className="dot-b" /></span>
                  <button type="button" className="jz-round-btn" onClick={nextCard} aria-label="การ์ดถัดไป"><ChevronRight size={20} /></button>
                </div>
                {flashFlipped ? (
                  <div className="jz-flash-actions">
                    <button type="button" className="jz-sheet-secondary" onClick={rateFlashForgotten}>ยังจำไม่ได้</button>
                    <button type="button" className="jz-save-all" onClick={rateFlashRemembered}>รู้แล้ว ไปต่อเลย! 🚀</button>
                  </div>
                ) : (
                  <button type="button" className="jz-save-all" onClick={flipFlash}>เปิดคำตอบ</button>
                )}
              </>
            ))}

            {practiceMode === "listen" && <div className="jz-listen-embed"><ListeningPage embedded /></div>}

            {practiceMode === "quiz" && (<>
            {savedWords.length < 4 ? (
              <div className="juzi-practice-empty">
                <JuziMascot pose="practice" size={112} />
                <h2>มาเริ่มฝึกกันเถอะ</h2>
                <p>บันทึกคำศัพท์อย่างน้อย 4 คำ แล้วกลับมาฝึกด้วยแฟลชการ์ดและควิซได้เลย</p>
                <div className="juzi-practice-count">ตอนนี้มี {savedWords.length} / 4 คำ</div>
                <button type="button" onClick={()=>{setActiveTab("home");setShowSaved(false);}}>ไปแกะประโยคเพื่อเก็บคำศัพท์ <ArrowRight size={16}/></button>
              </div>
            ) : quizQuestions.length === 0 ? (
              <div style={cardBox({ padding: "20px" })}>
                <div style={{ fontSize: "15px", fontWeight: 800 }}>เลือกชุดคำศัพท์ที่จะฝึก</div>
                <p style={{ color: C.inkSoft, fontSize: "12px", lineHeight: 1.6, margin: "5px 0 14px" }}>ควิซจะใช้คำศัพท์ที่คุณบันทึกไว้เท่านั้น และให้ความสำคัญกับคำที่ถึงเวลาทบทวน</p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "10px" }}>
                  <button onClick={() => generateQuiz("due")} style={{ ...sealBtnFilled(), justifyContent: "center", padding: "13px", background: "linear-gradient(105deg,#F34F73,#F77D8C)", border: 0 }}>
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
                <JuziMascot pose={quizScore >= Math.ceil(quizQuestions.length * 0.8) ? "award" : "cheer"} size={120} />
                <div style={{ fontSize: "13px", fontWeight: 700, color: C.inkSoft, margin: "4px 0 10px" }}>
                  {quizScore >= Math.ceil(quizQuestions.length * 0.8) ? "เก่งมาก! รอบนี้จำได้เกือบหมดเลย" : "ดีขึ้นทุกรอบ ลองอีกครั้งไปด้วยกันนะ"}
                </div>
                <div style={{ fontSize: "15px", color: C.inkSoft, marginBottom: "6px" }}>คะแนนของคุณ</div>
                <div style={{ fontSize: "40px", fontWeight: 900, color: C.gold }}>{quizScore} / {quizQuestions.length}</div>
                <button onClick={() => generateQuiz("all")} className="jz-save-all" style={{ width: "100%", marginTop: "16px" }}>เล่นอีกครั้ง</button>
                <button type="button" className="jz-sheet-secondary" style={{ width: "100%", marginTop: "9px" }} onClick={() => { setActiveTab("home"); setShowSaved(false); }}>กลับหน้าแรก</button>
              </div>
            ) : (
              <div style={cardBox({ padding: "22px" })}>
                <div style={{ fontSize: "12px", color: C.inkSoft, marginBottom: "14px" }}>ข้อที่ {quizIdx + 1} / {quizQuestions.length} · คะแนน {quizScore}</div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                  <span style={{ fontSize: "10px", color: C.jade, fontWeight: 800, letterSpacing: ".04em" }}>จากคลังคำของคุณ</span>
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
                  <div style={{ background: "#EAF2EF", borderRadius: "8px", padding: "12px", marginTop: "14px", textAlign: "left", display: "flex", gap: "10px", alignItems: "center" }}>
                    <JuziMascot pose={quizSelected === quizQuestions[quizIdx].correctIndex ? "success" : "cheer"} size={52} />
                    <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: "12px", fontWeight: 800, color: quizSelected === quizQuestions[quizIdx].correctIndex ? C.jade : C.seal }}>
                      {quizSelected === quizQuestions[quizIdx].correctIndex ? "ถูกต้องเลย! จำคำนี้ได้แล้ว" : "ไม่เป็นไรนะ คำตอบที่ถูกต้องคือ"}
                    </div>
                    <div style={{ display: "flex", alignItems: "baseline", gap: "9px", flexWrap: "wrap", marginTop: "5px" }}>
                      <span style={{ fontFamily: "'Noto Serif SC', serif", fontSize: "23px", color: C.seal }}>{quizQuestions[quizIdx].word.hanzi}</span>
                      <span style={{ color: C.indigo, fontSize: "12px" }}>{quizQuestions[quizIdx].word.pinyin}</span>
                      <span style={{ color: C.inkSoft, fontSize: "12px" }}>{quizQuestions[quizIdx].word.thai}</span>
                    </div>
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
            </>)}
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
              style={{ minHeight: "300px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", background: "#FFF8F5", border: `1px solid ${C.cardEdge}`, borderRadius: "8px", padding: "24px", cursor: "pointer", userSelect: "none" }}>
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
    ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineCap="round"; ctx.lineJoin="round"; ctx.lineWidth=8; ctx.strokeStyle="#38262D";
  }
  function move(e) { if (!drawing.current) return; const p=point(e); const ctx=canvasRef.current.getContext("2d"); ctx.lineTo(p.x,p.y); ctx.stroke(); }
  function stop() { drawing.current=false; }
  function clear() { const c=canvasRef.current; c.getContext("2d").clearRect(0,0,c.width,c.height); setHasInk(false); }
  return (
    <section style={{ marginTop: "28px", padding: "22px", borderRadius: "22px", background: "linear-gradient(135deg,#FFF8F5,#FFF5F1)", border: "1px solid #F3E4DE" }}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}>
        <div><div style={{fontSize:11,fontWeight:800,letterSpacing:".12em",color:"#E04166"}}>ฝึกเขียนให้จำ</div><h3 style={{margin:"5px 0 0",fontSize:19,color:"#38262D"}}>ลองคัดคำนี้ด้วยตัวเอง</h3><p style={{margin:"4px 0 0",fontSize:12,color:"#7A666B"}}>ฝึกเขียนตามรูปตัวอักษร แล้วนึกความหมายไปพร้อมกัน</p></div>
        <button type="button" onClick={clear} style={{border:"1px solid #F0DFD9",background:"#fff",borderRadius:12,padding:"8px 12px",fontSize:12,cursor:"pointer"}}>ล้างกระดาน</button>
      </div>
      <div style={{display:"flex",gap:14,flexWrap:"wrap",alignItems:"center",marginTop:16}}>
        <div style={{position:"relative",width:"100%",flex:"1 1 220px",maxWidth:280,aspectRatio:"1",borderRadius:18,overflow:"hidden",background:"#fff",border:"1px solid #F0DFD9"}}>
          <div style={{position:"absolute",inset:0,display:"grid",placeItems:"center",fontFamily:"'Noto Serif SC',serif",fontSize:180,color:"#F3E4DE",userSelect:"none",pointerEvents:"none"}}>{hanzi}</div>
          <svg viewBox="0 0 260 260" style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none"}}><path d="M130 0V260M0 130H260M0 0L260 260M260 0L0 260" stroke="#F0DFD9" strokeWidth="1" strokeDasharray="5 6" fill="none"/></svg>
          <canvas ref={canvasRef} width={520} height={520} style={{position:"absolute",inset:0,width:"100%",height:"100%",touchAction:"none",cursor:"crosshair"}} onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop}/>
        </div>
        <div style={{flex:"1 1 180px",minWidth:170}}><div style={{fontFamily:"'Noto Serif SC',serif",fontSize:42,color:"#38262D"}}>{hanzi}</div><div style={{fontSize:13,color:"#5E4A50",lineHeight:1.8}}>มองตัวอักษรจาง ๆ เป็นแนวทาง แล้วลากนิ้วหรือเมาส์เขียนทับลงไป</div><div style={{marginTop:12,fontSize:12,fontWeight:700,color:hasInk?"#E04166":"#8C777B"}}>{hasInk?"เริ่มฝึกเขียนแล้ว ✓":"พื้นที่ฝึกเขียนพร้อมแล้ว"}</div><div style={{marginTop:8,fontSize:11,color:"#8C777B"}}>กระดานนี้ใช้ฝึกคัดด้วยมือ ยังไม่ใช่ระบบตรวจลำดับขีด</div></div>
      </div>
    </section>
  );
}

function BreakdownView({ chars }) {
  if (!Array.isArray(chars) || chars.length === 0) {
    return <div className="jz-vd-meta">ยังไม่มีข้อมูลการแยกตัวอักษร</div>;
  }
  return (
    <div className="jz-bd">
      {chars.map((ch, i) => (
        <div key={`${ch.hanzi || "char"}-${i}`} className="jz-bd-char">
          <div className="jz-bd-head">
            <b lang="zh">{ch.hanzi}</b>
            <span>{ch.pinyin || "-"}</span>
            <small>{ch.meaning || "-"}</small>
          </div>
          {Array.isArray(ch.components) && ch.components.length > 0 && (
            <>
              <div className="jz-bd-label">ส่วนประกอบ</div>
              <div className="jz-bd-row">
                {ch.components.map((c, j) => (
                  <span key={`${c.hanzi || "component"}-${j}`} className="jz-bd-chip">
                    <b lang="zh">{c.hanzi}</b> {c.pinyin || ""} {c.meaning ? `· ${c.meaning}` : ""}
                  </span>
                ))}
              </div>
            </>
          )}
          {Array.isArray(ch.related) && ch.related.length > 0 && (
            <>
              <div className="jz-bd-label">คำที่มีตัวนี้</div>
              <div className="jz-bd-row">
                {ch.related.map((r, j) => (
                  <span key={`${r.hanzi || "related"}-${j}`} className="jz-bd-chip jz-bd-related">
                    <b lang="zh">{r.hanzi}</b> {r.pinyin || ""}<small>{r.meaning || ""}</small>
                  </span>
                ))}
              </div>
            </>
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

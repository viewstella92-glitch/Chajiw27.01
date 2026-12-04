"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Volume2, RotateCcw, Check, ChevronLeft, ChevronRight, BookOpen, PenLine, Puzzle, Maximize2 } from "lucide-react";
import { cloudEnabled, loadCloudData, saveCloudData } from "../../lib/cloud";
import JuziMascot from "../../components/JuziMascot";

const SAVED_KEY = "parseit:saved-words";
const QUEUE_KEY = "parseit:review-queue";
const BREAKDOWN_PREFIX = "parseit-cache:breakdown-v3:";

function wordKey(word) {
  return `${word.hanzi}__${word.pinyin || ""}`;
}
function speak(text) {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  utterance.rate = 0.78;
  window.speechSynthesis.speak(utterance);
}
function readJSON(key, fallback) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
}
function splitPinyin(value, count) {
  const parts = String(value || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === count) return parts;
  if (count === 1) return [value || ""];
  return Array.from({ length: count }, (_, i) => parts[i] || (i === 0 ? value || "" : ""));
}

export default function WordLearningPage() {
  const [word, setWord] = useState(null);
  const [paramsReady, setParamsReady] = useState(false);
  const [savedWords, setSavedWords] = useState([]);
  const [breakdown, setBreakdown] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("learn");
  const [queue, setQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [rated, setRated] = useState(false);
  const [rating, setRating] = useState(false);
  const [infoTab, setInfoTab] = useState("examples");
  const [revealedExamples, setRevealedExamples] = useState({});

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reviewMode = params.get("mode") === "review";
    const saved = readJSON(SAVED_KEY, []);
    const reviewQueue = reviewMode ? readJSON(QUEUE_KEY, []) : [];
    const index = Math.max(0, Number(params.get("index") || 0));
    const selected = reviewMode
      ? saved.find((item) => item.hanzi === reviewQueue[index]?.hanzi && (item.pinyin || "") === (reviewQueue[index]?.pinyin || "")) || reviewQueue[index]
      : { hanzi: params.get("hanzi") || "", pinyin: params.get("pinyin") || "", thai: params.get("thai") || "" };
    setSavedWords(saved);
    setMode(reviewMode ? "review" : "learn");
    setQueue(reviewQueue);
    setQueueIndex(index);
    setWord(selected?.hanzi ? selected : null);
    setParamsReady(true);
  }, []);

  useEffect(() => {
    if (!word?.hanzi) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    setBreakdown(null);
    const key = `${word.hanzi}__${word.pinyin || ""}`;
    const cached = readJSON(BREAKDOWN_PREFIX + key, null);
    if (cached) {
      setBreakdown(Array.isArray(cached) ? { chars: cached } : cached);
      setLoading(false);
      return;
    }
    fetch("/api/breakdown", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hanzi: word.hanzi, pinyin: word.pinyin || "" }),
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || data.error) throw new Error(data.error || "โหลดข้อมูลคำศัพท์ไม่สำเร็จ");
        if (!Array.isArray(data.chars)) throw new Error("ข้อมูลแยกตัวอักษรไม่สมบูรณ์");
        if (!cancelled) {
          setBreakdown(data);
          try { localStorage.setItem(BREAKDOWN_PREFIX + key, JSON.stringify(data)); } catch {}
        }
      })
      .catch((err) => { if (!cancelled) setError(err.message || "เกิดข้อผิดพลาด"); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [word?.hanzi, word?.pinyin]);

  const characters = useMemo(() => Array.from(word?.hanzi || ""), [word?.hanzi]);
  const pinyinParts = useMemo(() => splitPinyin(word?.pinyin, characters.length), [word?.pinyin, characters.length]);
  const isSaved = savedWords.some((item) => word && wordKey(item) === wordKey(word));
  const wordInfo = breakdown?.wordInfo || {};
  const wordExamples = Array.isArray(wordInfo.examples) ? wordInfo.examples : [];
  const wordCollocations = Array.isArray(wordInfo.collocations) ? wordInfo.collocations : [];
  const wordSimilarWords = Array.isArray(wordInfo.similarWords) ? wordInfo.similarWords : [];

  async function rateReview(remembered) {
    if (!word || mode !== "review" || rated || rating) return;
    setRating(true);
    const now = new Date();
    const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
    let baseWords = savedWords;
    let cloudPayload = null;
    let cloudReadSucceeded = !cloudEnabled;
    if (cloudEnabled) {
      try {
        cloudPayload = await loadCloudData();
        cloudReadSucceeded = true;
        if (Array.isArray(cloudPayload?.savedWords)) {
          const cloudWords = cloudPayload.savedWords;
          const merged = [...cloudWords];
          for (const localItem of savedWords) {
            if (!merged.some((item) => wordKey(item) === wordKey(localItem))) merged.push(localItem);
          }
          baseWords = merged;
          const cloudWord = cloudWords.find((item) => wordKey(item) === wordKey(word));
          const localWord = savedWords.find((item) => wordKey(item) === wordKey(word));
          if (cloudWord && localWord) {
            baseWords = baseWords.map((item) => wordKey(item) === wordKey(word)
              ? { ...item, reviewCount: Math.max(item.reviewCount || 0, cloudWord.reviewCount || 0), lastReviewed: [item.lastReviewed, cloudWord.lastReviewed].filter(Boolean).sort().at(-1) || null }
              : item);
          }
        }
      } catch (err) { console.warn("Juzi review cloud read failed:", err?.message || err); }
    }
    const updated = baseWords.map((item) => wordKey(item) === wordKey(word)
      ? { ...item, reviewCount: remembered ? (item.reviewCount || 0) + 1 : 0, lastReviewed: today, updatedAt: now.toISOString() }
      : item);
    setSavedWords(updated);
    let nextStats = { date: today, sentences: 0, newWords: 0, reviews: 0, listening: 0 };
    let nextActivity = readJSON("parseit:activity", []);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(updated));
      const previousStats = readJSON("parseit:daily-stats", nextStats);
      const baseStats = previousStats.date === today ? previousStats : nextStats;
      nextStats = { ...baseStats, reviews: (baseStats.reviews || 0) + 1 };
      if (!nextActivity.includes(today)) nextActivity = [...nextActivity, today];
      localStorage.setItem("parseit:daily-stats", JSON.stringify(nextStats));
      localStorage.setItem("parseit:activity", JSON.stringify(nextActivity));
    } catch {}
    if (cloudEnabled && cloudReadSucceeded) {
      try {
        await saveCloudData({ ...(cloudPayload || {}), savedWords: updated, dailyStats: nextStats, activity: nextActivity });
      } catch (err) { console.warn("Juzi review cloud save failed:", err?.message || err); }
    }
    setRated(true);
    setRating(false);
  }

  function goToQueue(nextIndex) {
    if (nextIndex < 0 || nextIndex >= queue.length) {
      window.location.href = "/";
      return;
    }
    window.location.href = "/word?mode=review&index=" + nextIndex;
  }

  if (!paramsReady) {
    return <main className="word-page"><p className="loading">กำลังเปิดหน้าคำศัพท์…</p></main>;
  }

  if (!word) {
    return <main className="word-page"><button className="back-button" onClick={() => window.location.href = "/"}><ArrowLeft size={17}/> กลับหน้าหลัก</button><p>ไม่พบคำศัพท์ที่ต้องการเปิด</p></main>;
  }

  return (
    <main className="word-page">
      <style>{`
        *{box-sizing:border-box} body{margin:0;background:#F5F8F5;color:#20343A;font-family:Inter,'Noto Sans Thai',sans-serif}
        .word-page{max-width:1120px;margin:0 auto;padding:26px 24px 80px}
        .back-button,.soft-button,.primary-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:13px;padding:10px 15px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
        .back-button,.soft-button{background:#fff;border:1px solid #DCE8E4;color:#35545A}
        .primary-button{background:#176B67;border:1px solid #176B67;color:#fff}
        .word-hero{margin-top:18px;padding:32px;border-radius:28px;color:#fff;background:radial-gradient(circle at 84% 18%,rgba(255,190,139,.25),transparent 24%),linear-gradient(120deg,#203A52,#176B67 65%,#559A84);box-shadow:0 20px 50px rgba(28,75,73,.16)}
        .eyebrow{font-size:10px;letter-spacing:.16em;font-weight:850;color:#A9DDC8}.word-title{display:flex;align-items:center;gap:24px;flex-wrap:wrap}
        .word-glyph{font:700 76px 'Noto Serif SC',serif;min-width:126px;height:136px;display:grid;place-items:center;border-radius:30px;background:linear-gradient(145deg,#FFF9E9,#F4DDBB);color:#1D5B56;box-shadow:0 15px 30px #153d3d66;transform:rotate(-4deg)}
        .word-pinyin{font-size:19px;color:#C6E5D9;margin-top:7px}.word-meaning{font-size:17px;margin-top:5px;color:#fff}.hero-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:19px}
        .content-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:18px}.panel{background:#fff;border:1px solid #E0EAE5;border-radius:22px;padding:22px;box-shadow:0 9px 28px rgba(34,67,58,.045);min-width:0}
        .panel h2{font-size:17px;margin:0 0 5px;color:#24434A}.panel-sub{font-size:11px;color:#899A98;margin:0 0 16px;line-height:1.6}.char-list{display:grid;gap:12px}
        .char-card{border:1px solid #E3ECE7;border-radius:17px;padding:15px;background:linear-gradient(145deg,#FCFDFC,#F5F9F6)}
        .char-head{display:flex;align-items:center;gap:12px}.char-large{font:700 40px 'Noto Serif SC',serif;color:#176B67}.char-meta{font-size:12px;color:#60777A;line-height:1.7}.tag{display:inline-block;margin:7px 5px 0 0;padding:5px 8px;border-radius:9px;background:#EAF4EF;color:#3D806A;font-size:10px}
        .component-row,.related-row{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}.component-chip,.related-chip{border:1px solid #E1EAE5;border-radius:11px;background:#fff;padding:8px 10px}.related-chip{cursor:pointer;text-align:left;font:inherit;transition:transform .16s ease,border-color .16s ease,background .16s ease}.related-chip:hover{transform:translateY(-2px);border-color:#8AB9A5;background:#F5FAF6}.component-chip strong,.related-chip strong{font:700 20px 'Noto Serif SC',serif;color:#315D57}.component-chip small,.related-chip small{display:block;color:#7D9290;font-size:10px;margin-top:3px}
        .tip-box{margin-top:11px;border-radius:13px;padding:11px 12px;background:#FFF5E9;color:#866447;font-size:12px;line-height:1.7}.section-label{font-size:10px;letter-spacing:.08em;font-weight:850;color:#7C9C8E;margin-top:13px}
        .worksheet-panel{margin-top:18px}.worksheet-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.worksheet-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:16px}
        .practice-character{border:1px solid #DDE8E2;border-radius:15px;padding:12px;background:#FBFDFB;break-inside:avoid}.practice-head{display:flex;align-items:baseline;gap:9px;margin-bottom:9px}.practice-head strong{font:700 25px 'Noto Serif SC',serif;color:#176B67}.practice-head span{font-size:11px;color:#6D8582}
        .practice-boxes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}.practice-cell{aspect-ratio:1;border:1px solid #B9C9C0;border-radius:3px;position:relative;display:grid;place-items:center;background:#fff;overflow:hidden}
        .practice-cell:before,.practice-cell:after{content:"";position:absolute;pointer-events:none}.practice-cell:before{left:50%;top:0;bottom:0;border-left:1px dashed #D7E1DB}.practice-cell:after{top:50%;left:0;right:0;border-top:1px dashed #D7E1DB}
        .practice-cell .guide{font:60px 'Noto Serif SC',serif;color:#DCE5DF;z-index:1}.practice-cell .cell-number{position:absolute;top:3px;left:4px;color:#A5B4AC;font-size:8px}
        .practice-note{font-size:10px;color:#8A9A94;margin-top:8px}.word-insight-panel{margin-top:18px;position:relative;overflow:hidden}.word-insight-panel:before{content:"";position:absolute;width:190px;height:190px;border-radius:50%;background:#EAF5EF;right:-70px;top:-85px;pointer-events:none}.insight-intro{position:relative;display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}.insight-badge{padding:7px 10px;border-radius:999px;background:#FDF1E8;color:#A56C4E;font-size:10px;font-weight:800}.insight-highlight{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:16px;position:relative}.insight-box{padding:15px;border-radius:16px;background:#F4F8F5;border:1px solid #E5EEE8}.insight-box.origin{background:#FFF7EF;border-color:#F4E5D5}.insight-label{font-size:10px;font-weight:850;color:#7B9589;letter-spacing:.04em;margin-bottom:6px}.insight-copy{font-size:13px;line-height:1.8;color:#405C58}.insight-tabs{display:flex;gap:7px;flex-wrap:wrap;margin:19px 0 12px}.insight-tab{border:1px solid #E0EAE4;background:#fff;border-radius:999px;padding:8px 13px;font:inherit;font-size:11px;font-weight:750;color:#6C8279;cursor:pointer}.insight-tab.active{background:#176B67;border-color:#176B67;color:#fff}.example-card{padding:14px;border:1px solid #E2ECE6;border-radius:15px;background:#FCFDFC;margin-top:9px}.example-hanzi{font:600 22px "Noto Serif SC",serif;color:#244E49;line-height:1.5}.example-pinyin{font-size:11px;color:#769087;margin-top:3px}.example-meaning{font-size:12px;color:#4C6961;margin-top:8px;padding-top:8px;border-top:1px dashed #DCE8E0}.insight-mini-btn{border:0;background:#EAF4EE;color:#31735D;border-radius:10px;padding:7px 10px;font:inherit;font-size:10px;font-weight:800;cursor:pointer}.insight-list{display:flex;gap:8px;flex-wrap:wrap}.insight-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid #E0EAE4;background:#F8FBF8;border-radius:12px;padding:9px 11px;color:#345A51;font:inherit;cursor:pointer}.insight-chip strong{font:700 18px "Noto Serif SC",serif}.insight-chip small{display:block;font-size:10px;color:#82968D}.insight-empty{padding:14px;border-radius:13px;background:#F5F8F5;color:#84958E;font-size:12px;line-height:1.7}.review-bar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:18px;padding:15px 18px;border-radius:18px;background:#EEF6F1;border:1px solid #D9E9DF}
        .loading{padding:22px;border-radius:16px;background:#F4F8F5;color:#6E8580;font-size:13px}.error{padding:14px;border-radius:14px;background:#FFF0ED;color:#A65B4C;font-size:12px}
        @media(max-width:720px){.word-page{padding:14px 12px 50px}.word-hero{padding:22px;border-radius:22px}.word-glyph{min-width:88px;height:96px;font-size:56px;border-radius:22px}.content-grid{grid-template-columns:1fr}.panel{padding:17px}.worksheet-grid{grid-template-columns:1fr}.practice-boxes{gap:4px}.practice-cell .guide{font-size:54px}}
        @page{size:A4 portrait;margin:12mm}
        @media print{body{background:#fff!important}.word-page{max-width:none;padding:0}.back-button,.word-hero,.content-grid,.worksheet-toolbar button,.review-bar,.screen-only{display:none!important}.worksheet-panel{margin:0;padding:0;border:0;box-shadow:none}.worksheet-panel h2{font-size:16pt}.worksheet-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8mm 6mm}.practice-character{padding:5mm;border:1px solid #777}.practice-boxes{gap:2mm}.practice-cell{border:1px solid #777}.practice-cell:before,.practice-cell:after{border-color:#bbb}.practice-cell .guide{color:#e5e5e5!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}.practice-note{color:#555}}
        /* Juzi Word Studio refresh: clearer hierarchy, calmer rhythm, safer overflow */
        body{font-family:'Noto Sans Thai',Inter,sans-serif!important;font-size:15px;line-height:1.75;color:#243B3D}
        .word-page{max-width:1040px;padding:22px 28px 72px}
        .word-page button{font-family:'Noto Sans Thai',Inter,sans-serif}
        .word-page h2{font-family:'Noto Sans Thai',sans-serif;font-size:18px!important;font-weight:700;letter-spacing:-.025em;line-height:1.45}
        .back-button,.soft-button,.primary-button{font-size:13px;min-height:42px;border-radius:12px}
        .word-hero{margin-top:14px;padding:28px 32px;border-radius:25px;box-shadow:0 16px 36px rgba(28,75,73,.12)}
        .eyebrow{font-size:10px;letter-spacing:.12em}
        .word-title{gap:22px}
        .word-glyph{font-family:'Noto Serif SC',serif;font-size:70px;width:116px;min-width:116px;height:116px;border-radius:24px;transform:none}
        .word-title>div:last-child>div:nth-child(2){font-family:'Noto Sans Thai',sans-serif;font-size:27px!important;line-height:1.4;letter-spacing:-.03em}
        .word-pinyin{font-size:17px;line-height:1.5}
        .word-meaning{font-size:15px;line-height:1.65}
        .content-grid{grid-template-columns:minmax(0,1.08fr) minmax(0,.92fr);gap:14px;margin-top:14px;align-items:start}
        .panel{padding:20px;border-radius:19px;box-shadow:0 5px 20px rgba(34,67,58,.035)}
        .panel-sub{font-size:12px;line-height:1.75;margin-bottom:13px}
        .char-list{gap:9px}
        .char-card{padding:13px;border-radius:14px}
        .char-large,.component-chip strong,.related-chip strong,.practice-head strong,.example-hanzi,.insight-chip strong{font-family:'Noto Serif SC',serif}
        .char-meta{font-size:12px;line-height:1.8}
        .section-label{font-size:11px;letter-spacing:0;margin-top:11px}
        .component-chip,.related-chip{max-width:100%;min-width:0}
        .related-chip small{overflow-wrap:anywhere;line-height:1.5}
        .tip-box{font-size:12px;line-height:1.8}
        .word-insight-panel{margin-top:14px}
        .insight-intro{align-items:center}
        .insight-highlight{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:12px}
        .insight-box{min-width:0;padding:13px;border-radius:14px}
        .insight-copy{font-size:13px;line-height:1.85;overflow-wrap:anywhere}
        .insight-tabs{margin:15px 0 10px;gap:6px}
        .insight-tab{font-size:12px;padding:8px 12px}
        .example-card{padding:13px;border-radius:13px}
        .example-hanzi{font-size:21px;line-height:1.55}
        .example-pinyin,.example-meaning{font-size:12px;line-height:1.75}
        .insight-chip{max-width:100%;min-width:0;overflow-wrap:anywhere}
        .insight-chip span{min-width:0}
        .insight-chip small{line-height:1.55;overflow-wrap:anywhere}
        .worksheet-panel{margin-top:14px;padding:17px 20px}
        .worksheet-toolbar{align-items:center}
        .worksheet-panel .panel-sub{max-width:570px}
        .review-bar{margin-top:14px}
        .practice-note{font-size:10px;line-height:1.7}
        @media(max-width:760px){
          .word-page{padding:13px 13px 48px}
          .word-hero{padding:20px;border-radius:20px}
          .word-glyph{width:86px;min-width:86px;height:92px;font-size:53px;border-radius:19px}
          .word-title{gap:15px;flex-wrap:nowrap;align-items:center}
          .word-title>div:last-child{min-width:0}
          .word-title>div:last-child>div:nth-child(2){font-size:23px!important;overflow-wrap:anywhere}
          .word-pinyin{font-size:15px}
          .word-meaning{font-size:14px}
          .content-grid{grid-template-columns:minmax(0,1fr);gap:11px}
          .panel{padding:16px;border-radius:17px}
          .insight-highlight{grid-template-columns:minmax(0,1fr)}
          .insight-intro{align-items:flex-start}
          .insight-badge{white-space:normal}
          .worksheet-panel{padding:16px}
          .worksheet-toolbar{align-items:flex-start}
          .worksheet-toolbar .primary-button{width:100%}
          .hero-actions{gap:7px}
          .hero-actions button{flex:1 1 auto}
          .review-bar{align-items:flex-start}
        }
        @media(max-width:380px){
          .word-title{gap:11px}
          .word-glyph{width:72px;min-width:72px;height:78px;font-size:45px}
          .word-title>div:last-child>div:nth-child(2){font-size:20px!important}
          .hero-actions button{width:100%}
          .insight-tabs{display:grid;grid-template-columns:1fr}
          .insight-tab{text-align:center}
        }
        @media(prefers-reduced-motion:reduce){.related-chip{transition:none}.related-chip:hover{transform:none}}

        /* Juzi pastel theme (matches the main app) */
        body{background:#FFF8F2!important;color:#38262D!important}
        .word-page{max-width:520px!important;padding:16px 14px 60px!important}
        .back-button,.soft-button{background:#fff!important;border:1px solid #F3E4DE!important;color:#5E4A50!important;border-radius:999px!important}
        .primary-button{background:linear-gradient(105deg,#F34F73,#F77D8C)!important;border:0!important;color:#fff!important;border-radius:999px!important;box-shadow:0 8px 18px rgba(243,79,115,.25)}
        .word-hero{background:linear-gradient(145deg,#FFF0E6 0%,#FCE6E7 57%,#EDEAF7 100%)!important;color:#38262D!important;box-shadow:0 10px 26px rgba(138,85,90,.10)!important;border-radius:28px!important;padding:22px!important}
        .word-hero *{color:#38262D}
        .eyebrow{color:#E66B83!important}
        .word-glyph{width:auto!important;min-width:104px!important;padding:0 16px!important;white-space:nowrap!important;font-size:clamp(44px,13vw,64px)!important;transform:none!important;background:#fff!important;color:#38262D!important;box-shadow:0 10px 22px rgba(138,85,90,.14)!important;border-radius:24px!important}
        .word-pinyin{color:#5E4A50!important}.word-meaning{color:#38262D!important}
        .content-grid{grid-template-columns:1fr!important}
        .panel{background:#fff!important;border:1px solid #F3E4DE!important;border-radius:24px!important;box-shadow:0 8px 22px rgba(138,85,90,.06)!important}
        .panel h2{color:#38262D!important;font-family:'Mali','Noto Sans Thai',sans-serif!important}
        .panel-sub,.char-meta,.practice-note,.section-label{color:#8C777B!important}
        .char-card,.practice-character,.example-card{background:#FFF8F5!important;border-color:#F3E4DE!important;border-radius:18px!important}
        .char-large,.practice-head strong,.component-chip strong,.related-chip strong,.example-hanzi,.insight-chip strong{color:#38262D!important}
        .tag{background:#FFE8EC!important;color:#E04166!important}
        .component-chip,.related-chip,.insight-chip{border-color:#F3E4DE!important;background:#fff!important;border-radius:14px!important}
        .related-chip:hover{border-color:#F7B8C3!important;background:#FFF4F5!important}
        .tip-box,.insight-box.origin{background:#FFF5EC!important;color:#7A5A44!important}
        .insight-box{background:#FBF6F3!important;border-color:#F2E8E3!important}
        .insight-label{color:#E66B83!important}.insight-copy,.example-meaning{color:#4A383E!important}
        .insight-tab{border-color:#F0DFD9!important;color:#8C777B!important}
        .insight-tab.active{background:#FFE3E8!important;border-color:#F7B8C3!important;color:#E04166!important}
        .insight-mini-btn{background:#FFE8EC!important;color:#E04166!important;border-radius:999px!important}
        .insight-badge{background:#EEEAF8!important;color:#6F5E98!important}
        .word-insight-panel:before{background:#FFEFF1!important}
        .review-bar{background:#fff!important;border:1px solid #F3E4DE!important;border-radius:22px!important;box-shadow:0 8px 22px rgba(138,85,90,.06)}
        .loading{background:#FFF5EC!important;color:#8C777B!important}
        .practice-cell{border-color:#E8CFD4!important}.practice-cell:before,.practice-cell:after{border-color:#F3E1E4!important}.practice-cell .guide{color:#F2DDE1!important}
        @media print{body{background:#fff!important}.practice-cell{border-color:#777!important}.practice-cell .guide{color:#e5e5e5!important}}
      `}
      </style>

      <button className="back-button" onClick={() => window.location.href = "/"}><ArrowLeft size={16}/> กลับคลังคำศัพท์</button>
      <section className="word-hero">
        <div className="eyebrow">{mode === "review" ? "REVIEW SESSION · 复习" : "WORD LEARNING STUDIO · 字词探索"}</div>
        <div className="word-title" style={{marginTop:16}}>
          <div className="word-glyph">{word.hanzi}</div>
          <div>
            <div style={{fontSize:12,color:"#E66B83"}}>คำศัพท์ที่กำลังเรียน</div>
            <div style={{fontSize:25,fontWeight:850,marginTop:4}}>{word.hanzi}</div>
            <div className="word-pinyin">{word.pinyin || "ยังไม่มี Pinyin"}</div>
            <div className="word-meaning">{word.thai || "ยังไม่มีคำแปล"}</div>
            <div style={{fontSize:11,color:"#8C777B",marginTop:8}}>{word.pos ? "词性 · "+word.pos : ""}{word.hsk ? "   ·   HSK "+word.hsk : ""}</div>
          </div>
        </div>
        <div className="hero-actions">
          <button className="soft-button" onClick={() => speak(word.hanzi)}><Volume2 size={15}/> ฟังการออกเสียง</button>
          <button className="soft-button" onClick={() => { window.location.href = "/word/write?" + new URLSearchParams({ hanzi: word.hanzi, pinyin: word.pinyin || "", thai: word.thai || "" }).toString(); }}><PenLine size={15}/> เขียนทีละขีด</button>
        </div>
      </section>

      <div className="content-grid">
        <section className="panel">
          <h2><Puzzle size={17} style={{verticalAlign:"-3px",marginRight:7}}/>รากคำและส่วนประกอบ</h2>
          <p className="panel-sub">ดูว่าแต่ละตัวอักษรประกอบด้วยอะไร และมีส่วนช่วยสื่อความหมายอย่างไร</p>
          {loading && <div className="loading">กำลังเตรียมข้อมูลตัวอักษร…</div>}
          {error && <div className="error">{error}<button className="soft-button" style={{marginTop:10}} onClick={() => window.location.reload()}>ลองอีกครั้ง</button></div>}
          {!loading && !error && (
            <div className="char-list">
              {(breakdown?.chars || []).map((char, index) => (
                <article className="char-card" key={char.hanzi + index}>
                  <div className="char-head">
                    <div className="char-large">{char.hanzi || characters[index]}</div>
                    <div className="char-meta"><strong>{char.pinyin || pinyinParts[index] || ""}</strong><br/>{char.meaning || ""}<br/>{char.strokeCount ? char.strokeCount + " ขีด" : "ยังไม่มีจำนวนขีดที่ยืนยัน"}</div>
                  </div>
                  {char.radical && <div><span className="tag">部首 · {char.radical.hanzi} {char.radical.meaning || ""}</span></div>}
                  {char.components?.length > 0 && <>
                    <div className="section-label">ส่วนประกอบของตัวอักษร</div>
                    <div className="component-row">{char.components.map((part,i)=><div className="component-chip" key={part.hanzi+i}><strong>{part.hanzi}</strong><small>{part.pinyin || ""} {part.meaning || ""}</small></div>)}</div>
                  </>}
                  {char.related?.length > 0 && <>
                    <div className="section-label">พบตัวอักษรนี้ในคำอื่น</div>
                    <div className="related-row">{char.related.map((item,i)=><button type="button" className="related-chip" key={item.hanzi+i} onClick={() => { window.location.href = "/word?" + new URLSearchParams({ hanzi: item.hanzi, pinyin: item.pinyin || "", thai: item.meaning || "" }).toString(); }} aria-label={"เปิดข้อมูลคำว่า " + item.hanzi}><strong>{item.hanzi}</strong><small>{item.pinyin || ""} · {item.meaning || ""}</small></button>)}</div>
                  </>}
                  {char.memoryTip && <div className="tip-box"><strong>ทิปช่วยจำ</strong><br/>{char.memoryTip}</div>}
                </article>
              ))}
            </div>
          )}
          <p className="practice-note">หมายเหตุ: ข้อมูลราก部首/ส่วนประกอบเป็นคำอธิบายเพื่อการเรียนรู้ ควรตรวจสอบกับพจนานุกรมเมื่อใช้เป็นข้อมูลอ้างอิงทางวิชาการ</p>
        </section>

        <section className="panel">
          <h2><BookOpen size={17} style={{verticalAlign:"-3px",marginRight:7}}/>จำคำนี้ให้ได้มากกว่าแค่คำแปล</h2>
          <p className="panel-sub">ฝึกเชื่อมโยงเสียง รูปตัวอักษร และความหมาย</p>
          <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:9}}>
            <div style={{padding:13,borderRadius:14,background:"#FFF8F5"}}><div style={{fontSize:10,color:"#8C777B"}}>จำนวนตัวอักษร</div><strong style={{fontSize:24,color:"#38262D"}}>{characters.length}</strong></div>
            <div style={{padding:13,borderRadius:14,background:"#FFF5E9"}}><div style={{fontSize:10,color:"#A18465"}}>จำนวนพยางค์</div><strong style={{fontSize:24,color:"#C47B60"}}>{pinyinParts.filter(Boolean).length || characters.length}</strong></div>
          </div>
          <div style={{marginTop:15,fontSize:11,color:"#8C777B",fontWeight:800}}>แยกฝึกทีละพยางค์</div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:8}}>
            {characters.map((char,index)=><div key={char+index} style={{flex:"1 1 72px",padding:"13px 8px",borderRadius:14,textAlign:"center",background:"#FFF8F5",border:"1px solid #E1EAE5"}}><div style={{font:"32px 'Noto Serif SC',serif",color:"#38262D"}}>{char}</div><div style={{fontSize:11,color:"#8C777B"}}>{breakdown?.chars?.[index]?.pinyin || pinyinParts[index] || "—"}</div></div>)}
          </div>
          <div className="tip-box" style={{marginTop:16}}><strong>วิธีฝึกจำ 3 รอบ</strong><br/>1. มองตัวอักษรและอ่านออกเสียง<br/>2. ปิดคำแปลแล้วนึกความหมาย<br/>3. เขียนจากความจำก่อนดูตัวอย่าง</div>
        </section>
      </div>

      <section className="panel word-insight-panel">
        <div className="insight-intro">
          <div>
            <h2><BookOpen size={17} style={{verticalAlign:"-3px",marginRight:7}}/>ใช้คำนี้ให้เป็นธรรมชาติ</h2>
            <p className="panel-sub" style={{marginTop:6}}>เข้าใจทั้งนัยของคำ บริบท และวิธีนำไปใช้จริง ไม่ใช่แค่จำคำแปล</p>
          </div>
          <span className="insight-badge">REAL-LIFE CHINESE · 实用表达</span>
        </div>
        <div className="insight-highlight">
          <article className="insight-box"><div className="insight-label">ความหมายและนัยของคำ</div><div className="insight-copy">{wordInfo.meaningNuance || "กำลังเตรียมคำอธิบายความหมายเชิงลึก…"}</div></article>
          <article className="insight-box"><div className="insight-label">โครงสร้างและวิธีประกอบคำ</div><div className="insight-copy">{wordInfo.formation || "ดูความสัมพันธ์ของตัวอักษรแต่ละตัวด้านบน"}</div></article>
          {wordInfo.usage && <article className="insight-box"><div className="insight-label">ใช้ในสถานการณ์ไหน</div><div className="insight-copy">{wordInfo.usage}</div></article>}
          {wordInfo.origin && <article className="insight-box origin"><div className="insight-label">ที่มาของคำ · 词源</div><div className="insight-copy">{wordInfo.origin}</div></article>}
        </div>
        <div className="insight-tabs">
          <button className={"insight-tab "+(infoTab==="examples"?"active":"")} onClick={()=>setInfoTab("examples")}>ตัวอย่างประโยค</button>
          <button className={"insight-tab "+(infoTab==="collocations"?"active":"")} onClick={()=>setInfoTab("collocations")}>คำที่ใช้ร่วมกัน</button>
          <button className={"insight-tab "+(infoTab==="similar"?"active":"")} onClick={()=>setInfoTab("similar")}>คำใกล้เคียง</button>
        </div>
        {infoTab==="examples" && <div>
          {wordExamples.map((ex,i)=><article className="example-card" key={ex.hanzi+i}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
              <div><div className="example-hanzi">{ex.hanzi}</div><div className="example-pinyin">{ex.pinyin}</div></div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}><button className="insight-mini-btn" onClick={()=>speak(ex.hanzi)}>ฟังเสียง</button><button className="insight-mini-btn" onClick={()=>setRevealedExamples(v=>({...v,[i]:!v[i]}))}>{revealedExamples[i]?"ซ่อนคำแปล":"ดูคำแปล"}</button></div>
            </div>
            {revealedExamples[i] && <div className="example-meaning">{ex.meaning}</div>}
          </article>)}
          {!wordExamples.length && <div className="insight-empty">ยังไม่มีตัวอย่างประโยคสำหรับคำนี้</div>}
        </div>}
        {infoTab==="collocations" && <div className="insight-list">
          {wordCollocations.map((item,i)=><button className="insight-chip" key={item.hanzi+i} onClick={()=>speak(item.hanzi)}><strong>{item.hanzi}</strong><span><small>{item.pinyin}</small><small>{item.meaning}</small></span><Volume2 size={13}/></button>)}
          {!wordCollocations.length && <div className="insight-empty">ยังไม่มีรายการคำที่ใช้ร่วมกัน</div>}
        </div>}
        {infoTab==="similar" && <div className="insight-list">
          {wordSimilarWords.map((item,i)=><button className="insight-chip" key={item.hanzi+i} onClick={()=>{window.location.href="/word?"+new URLSearchParams({hanzi:item.hanzi,pinyin:item.pinyin||"",thai:item.meaning||""}).toString();}}><strong>{item.hanzi}</strong><span><small>{item.pinyin}</small><small>{item.meaning}</small></span><ChevronRight size={13}/></button>)}
          {!wordSimilarWords.length && <div className="insight-empty">ยังไม่มีคำใกล้เคียง</div>}
        </div>}
        <p className="practice-note">ข้อมูลคำอธิบายและตัวอย่างสร้างขึ้นเพื่อช่วยเรียนภาษา ควรตรวจสอบที่มาทางประวัติศาสตร์กับพจนานุกรมที่เชื่อถือได้ก่อนนำไปใช้อ้างอิง</p>
      </section>

      <section className="panel worksheet-panel">
        <div className="worksheet-toolbar">
          <div><h2><PenLine size={17} style={{verticalAlign:"-3px",marginRight:7}}/>พร้อมฝึกเขียนคำนี้หรือยัง?</h2><p className="panel-sub" style={{margin:"5px 0 0"}}>เปิดห้องเขียนอักษร มีพื้นที่ขนาดใหญ่ แยกทีละตัวอักษร พร้อมลำดับขีดเป็นแนวทาง</p></div>
          <button className="primary-button" onClick={() => { window.location.href = "/word/write?" + new URLSearchParams({ hanzi: word.hanzi, pinyin: word.pinyin || "", thai: word.thai || "" }).toString(); }}><Maximize2 size={15}/> เปิดห้องเขียนอักษร</button>
        </div>
        <div style={{display:"flex",gap:9,flexWrap:"wrap",marginTop:14}}>
          {characters.map((char,index)=><div key={char+index} style={{padding:"10px 15px",borderRadius:13,background:"#FFF8F5",border:"1px solid #F3E4DE",textAlign:"center",minWidth:76}}><div style={{font:"30px 'Noto Serif SC',serif",color:"#38262D"}}>{char}</div><div style={{fontSize:10,color:"#8C777B"}}>{breakdown?.chars?.[index]?.pinyin || pinyinParts[index] || "—"}</div></div>)}
        </div>
      </section>

      {mode === "review" && <section className="review-bar">
        <div style={{display:"flex",alignItems:"center",gap:10}}><JuziMascot pose="review" size={48}/><div><strong>ทบทวนคำที่ {queueIndex+1} / {queue.length}</strong><div style={{fontSize:11,color:"#8C777B",marginTop:4}}>{rated ? "บันทึกผลการทบทวนแล้ว" : "ลองนึกความหมายก่อนเลือกผลการจำ"}</div></div></div>
        {!rated ? <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button className="soft-button" disabled={rating} onClick={() => rateReview(false)}><RotateCcw size={15}/> {rating ? "กำลังบันทึก…" : "ยังจำไม่ได้"}</button><button className="primary-button" disabled={rating} onClick={() => rateReview(true)}><Check size={15}/> {rating ? "กำลังบันทึก…" : "จำได้"}</button></div> : <div style={{display:"flex",gap:8}}><button className="soft-button" onClick={() => goToQueue(queueIndex-1)}><ChevronLeft size={15}/> ก่อนหน้า</button><button className="primary-button" onClick={() => goToQueue(queueIndex+1)}>คำถัดไป <ChevronRight size={15}/></button></div>}
      </section>}
    </main>
  );
}

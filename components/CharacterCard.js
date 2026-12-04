"use client";
// Tap card for each character of a word: stroke order, how the character is
// built (meaning part + sound part), and common words that use it.
// Data comes from /api/char (verified sources, no AI). Stroke animation and
// writing practice use Hanzi Writer (MIT) with its stroke data (Arphic Public
// License), both loaded from a CDN.
import { useEffect, useRef, useState } from "react";

const TONE_COLORS = { 1: "#D9434B", 2: "#D98200", 3: "#2E9455", 4: "#3767C9", 5: "#8A8F98" };
function toneOf(py) {
  const s = String(py || "").normalize("NFD");
  if (/̄/.test(s)) return 1;
  if (/́/.test(s)) return 2;
  if (/̌/.test(s)) return 3;
  if (/̀/.test(s)) return 4;
  return 5;
}
const TONE_NAMES = { 1: "เสียง 1 (สูงคงที่)", 2: "เสียง 2 (ขึ้น)", 3: "เสียง 3 (ลงแล้วขึ้น)", 4: "เสียง 4 (ลงเร็ว)", 5: "เสียงเบา" };

let writerScript = null;
function loadHanziWriter() {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.HanziWriter) return Promise.resolve(window.HanziWriter);
  if (!writerScript) {
    writerScript = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/hanzi-writer@3/dist/hanzi-writer.min.js";
      s.async = true;
      s.onload = () => (window.HanziWriter ? resolve(window.HanziWriter) : reject(new Error("missing")));
      s.onerror = () => { writerScript = null; reject(new Error("load failed")); };
      document.head.appendChild(s);
    });
  }
  return writerScript;
}

const cache = new Map();
function fetchChar(ch) {
  if (!cache.has(ch)) {
    cache.set(ch, fetch(`/api/char?c=${encodeURIComponent(ch)}`).then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad")))).catch((e) => { cache.delete(ch); throw e; }));
  }
  return cache.get(ch);
}

const label = (m) => m?.th || m?.en || "";

function StrokeBox({ ch, onStrokes }) {
  const box = useRef(null);
  const writer = useRef(null);
  const [state, setState] = useState("loading");
  const [mode, setMode] = useState("idle");

  useEffect(() => {
    let alive = true;
    setState("loading");
    loadHanziWriter()
      .then((HW) => {
        if (!alive || !box.current) return;
        box.current.innerHTML = "";
        writer.current = HW.create(box.current, ch, {
          width: 132, height: 132, padding: 6,
          showOutline: true, strokeAnimationSpeed: 1.1, delayBetweenStrokes: 180,
          strokeColor: "#38262D", radicalColor: "#E04166", outlineColor: "#F1E3DE",
          drawingColor: "#3767C9", showHintAfterMisses: 2,
          onLoadCharDataSuccess: (d) => { if (alive) { setState("ready"); onStrokes?.(d?.strokes?.length || null); } },
          onLoadCharDataError: () => alive && setState("error"),
        });
      })
      .catch(() => alive && setState("error"));
    return () => { alive = false; };
  }, [ch]);

  const play = () => { setMode("play"); writer.current?.showCharacter(); writer.current?.animateCharacter({ onComplete: () => setMode("idle") }); };
  const quiz = () => {
    setMode("quiz");
    writer.current?.hideCharacter();
    writer.current?.quiz({ onComplete: () => { setMode("done"); setTimeout(() => setMode("idle"), 1800); } });
  };

  return (
    <div className="jz-cc-stroke">
      <div ref={box} className="jz-cc-canvas" aria-label={`ลำดับการเขียน ${ch}`} lang="zh">{state !== "ready" && <span className="jz-cc-big">{ch}</span>}</div>
      {state === "ready" && (
        <div className="jz-cc-stroke-btns">
          <button type="button" onClick={play}>▶ ดูลำดับขีด</button>
          <button type="button" onClick={quiz}>{mode === "quiz" ? "เขียนตามเส้น…" : mode === "done" ? "เก่งมาก 🎉" : "✍️ ลองเขียน"}</button>
        </div>
      )}
      {state === "error" && <small className="jz-cc-muted">ยังไม่มีข้อมูลลำดับขีดของตัวนี้</small>}
    </div>
  );
}

function OneChar({ ch, contextPinyin, onOpenWord, speak }) {
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState(false);
  const [strokes, setStrokes] = useState(null);

  useEffect(() => {
    let alive = true;
    setInfo(null); setErr(false);
    fetchChar(ch).then((d) => alive && setInfo(d)).catch(() => alive && setErr(true));
    return () => { alive = false; };
  }, [ch]);

  const py = contextPinyin || info?.pinyin || "";
  const tone = toneOf(py);
  const otherReadings = (info?.readings || []).filter((r) => r && r !== py);

  return (
    <article className="jz-cc">
      <div className="jz-cc-top">
        <StrokeBox ch={ch} onStrokes={setStrokes} />
        <div className="jz-cc-facts">
          <button type="button" className="jz-cc-py" style={{ color: TONE_COLORS[tone] }} onClick={() => speak?.(ch)} aria-label={`ฟังเสียง ${ch}`}>
            {py || "…"} <span aria-hidden="true">🔊</span>
          </button>
          <div className="jz-cc-tone" style={{ color: TONE_COLORS[tone] }}>{TONE_NAMES[tone]}</div>
          {info && <div className="jz-cc-mean">{label(info.meaning) || "—"}{!info.meaning?.th && info.meaning?.en && <small> (อังกฤษ)</small>}</div>}
          <div className="jz-cc-tags">
            {strokes && <span>{strokes} ขีด</span>}
            {info?.hsk && <span>{info.hsk}</span>}
            {info?.radical && <span title="部首 รากอักษร">部首 {info.radical.hanzi}{label(info.radical) ? ` · ${label(info.radical)}` : ""}</span>}
          </div>
          {otherReadings.length > 0 && <div className="jz-cc-muted">อ่านแบบอื่นได้: {otherReadings.join(", ")}</div>}
        </div>
      </div>

      {err && <p className="jz-cc-muted">โหลดข้อมูลตัวอักษรไม่สำเร็จ ลองเปิดใหม่อีกครั้ง</p>}
      {!info && !err && <p className="jz-cc-muted">กำลังโหลด…</p>}

      {info?.parts?.length > 0 && (
        <div className="jz-cc-section">
          <div className="jz-cc-h">🧩 ประกอบจาก</div>
          <div className="jz-cc-parts">
            {info.parts.map((p, i) => (
              <span key={p.hanzi + i} className={"jz-cc-part" + (p.role ? " is-" + p.role : "")}>
                <b lang="zh">{p.hanzi}</b>
                <span>{p.pinyin}</span>
                <span>{label(p.meaning)}</span>
                {p.role === "meaning" && <em>บอกความหมาย</em>}
                {p.role === "sound" && <em>บอกเสียง</em>}
              </span>
            ))}
          </div>
        </div>
      )}

      {info?.how && (
        <div className="jz-cc-section jz-cc-how">
          <div className="jz-cc-h">💡 {info.how.title}</div>
          <p>{info.how.text}</p>
          {info.how.tip && <p className="jz-cc-muted">{info.how.tip}</p>}
          {info.how.hintEn && <p className="jz-cc-muted">คำใบ้ (อังกฤษ): {info.how.hintEn}</p>}
        </div>
      )}
      {info && <p className="jz-cc-muted" style={{ marginTop: 12 }}>ส่วนประกอบและลำดับขีดมาจากฐานข้อมูลที่ตรวจแล้ว · คำแปลภาษาไทยบางส่วนสร้างโดย AI อาจคลาดเคลื่อนได้</p>}

      {info?.words?.length > 0 && (
        <div className="jz-cc-section">
          <div className="jz-cc-h">📚 คำที่ใช้ตัวนี้ (เรียงจากง่าย)</div>
          <div className="jz-cc-words">
            {info.words.map((w) => (
              <button type="button" key={w.hanzi} onClick={() => onOpenWord?.(w)} title={w.th || w.en}>
                <b lang="zh">{w.hanzi}</b><span>{w.pinyin}</span>{w.hsk && <small>{w.hsk}</small>}<small className="jz-cc-en">{w.th || w.en}</small>
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

export default function CharacterCard({ word, speak, onOpenWord }) {
  const chars = Array.from(String(word?.hanzi || "")).filter((c) => /\p{Script=Han}/u.test(c));
  const pys = String(word?.pinyin || "").trim().split(/\s+/);
  const [active, setActive] = useState(0);
  useEffect(() => setActive(0), [word?.hanzi]);
  if (!chars.length) return null;
  const idx = Math.min(active, chars.length - 1);

  return (
    <section className="jz-card jz-sheet-card jz-cc-wrap">
      <div className="jz-card-title"><span aria-hidden="true">🔍</span> เข้าใจทีละตัวอักษร</div>
      {chars.length > 1 && (
        <div className="jz-cc-pick" role="tablist">
          {chars.map((c, i) => (
            <button key={c + i} type="button" role="tab" aria-selected={i === idx} onClick={() => setActive(i)} lang="zh">{c}</button>
          ))}
        </div>
      )}
      <OneChar key={chars[idx] + idx} ch={chars[idx]} contextPinyin={pys.length === chars.length ? pys[idx] : ""} onOpenWord={onOpenWord} speak={speak} />
      <style>{`
        .jz-cc-pick{display:flex;gap:8px;margin:4px 0 12px}
        .jz-cc-pick button{font:600 22px 'Noto Serif SC',serif;width:48px;height:48px;border-radius:14px;border:1px solid #F1E3DE;background:#FFF8F5;color:#38262D;cursor:pointer}
        .jz-cc-pick button[aria-selected=true]{background:#38262D;color:#fff;border-color:#38262D}
        .jz-cc-top{display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap}
        .jz-cc-stroke{display:flex;flex-direction:column;align-items:center;gap:6px}
        .jz-cc-canvas{width:132px;height:132px;border-radius:16px;background:#FFF8F5;border:1px solid #F1E3DE;display:flex;align-items:center;justify-content:center}
        .jz-cc-big{font:600 84px 'Noto Serif SC',serif;color:#38262D}
        .jz-cc-stroke-btns{display:flex;gap:6px}
        .jz-cc-stroke-btns button{border:0;border-radius:10px;padding:7px 10px;background:#FDEDF0;color:#B23A57;font:inherit;font-size:12px;font-weight:700;cursor:pointer}
        .jz-cc-facts{flex:1;min-width:160px;display:flex;flex-direction:column;gap:6px}
        .jz-cc-py{all:unset;cursor:pointer;font-size:26px;font-weight:800}
        .jz-cc-tone{font-size:12px;font-weight:700}
        .jz-cc-mean{font-size:16px;color:#38262D;font-weight:700}
        .jz-cc-mean small{font-weight:400;color:#8C777B;font-size:11px}
        .jz-cc-tags{display:flex;gap:6px;flex-wrap:wrap}
        .jz-cc-tags span{font-size:12px;padding:4px 9px;border-radius:999px;background:#F6F1FA;color:#5E4A73}
        .jz-cc-muted{font-size:12px;color:#8C777B;line-height:1.6;margin:4px 0 0}
        .jz-cc-section{margin-top:14px}
        .jz-cc-h{font-size:13px;font-weight:800;color:#38262D;margin-bottom:8px}
        .jz-cc-parts{display:flex;gap:8px;flex-wrap:wrap}
        .jz-cc-part{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:72px;padding:8px 10px;border-radius:14px;background:#FFF8F5;border:1px solid #F1E3DE;font-size:12px;color:#6B5148}
        .jz-cc-part b{font:600 26px 'Noto Serif SC',serif;color:#38262D}
        .jz-cc-part em{font-style:normal;font-size:11px;font-weight:800;padding:2px 7px;border-radius:999px}
        .jz-cc-part.is-meaning{border-color:#BFE3CC;background:#F1FAF4}.jz-cc-part.is-meaning em{background:#DDF3E5;color:#2E7A4C}
        .jz-cc-part.is-sound{border-color:#C9D8F5;background:#F2F6FE}.jz-cc-part.is-sound em{background:#DCE6FB;color:#3355A6}
        .jz-cc-how p{font-size:13.5px;color:#4A383E;line-height:1.7;margin:0}
        .jz-cc-words{display:flex;gap:8px;flex-wrap:wrap}
        .jz-cc-words button{display:flex;flex-direction:column;align-items:flex-start;gap:1px;border:1px solid #F1E3DE;background:#fff;border-radius:12px;padding:8px 11px;cursor:pointer;font:inherit;color:#6B5148;font-size:11px}
        .jz-cc-en{max-width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#8C777B}
        .jz-cc-words b{font:600 18px 'Noto Serif SC',serif;color:#38262D}
      `}</style>
    </section>
  );
}

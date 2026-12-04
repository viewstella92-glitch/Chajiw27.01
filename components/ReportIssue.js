"use client";

import React, { useState } from "react";

const WORD_ISSUES = [
  ["pinyin", "พินอิน/เสียง"],
  ["meaning", "ความหมาย"],
  ["segmentation", "แยกคำผิด"],
  ["example", "ประโยคตัวอย่าง"],
  ["other", "อื่น ๆ"],
];
const SENTENCE_ISSUES = [
  ["translation", "คำแปลประโยค"],
  ["segmentation", "แยกคำผิด"],
  ["pinyin", "พินอิน/เสียง"],
  ["other", "อื่น ๆ"],
];

// Small "AI" tag for content written by AI, so learners know to double-check it.
export function AiBadge({ style }) {
  return (
    <span
      title="ส่วนนี้สร้างโดย AI อาจคลาดเคลื่อนได้"
      style={{ display: "inline-flex", alignItems: "center", padding: "1px 7px", borderRadius: 999, background: "#F1ECF8", color: "#7A6597", fontSize: 10, fontWeight: 800, letterSpacing: ".03em", verticalAlign: "middle", whiteSpace: "nowrap", ...style }}
    >
      AI
    </span>
  );
}

export default function ReportIssue({ sentence, word, shown, kind = "word" }) {
  const [open, setOpen] = useState(false);
  const [issue, setIssue] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | sent | error

  const issues = kind === "sentence" ? SENTENCE_ISSUES : WORD_ISSUES;

  async function send() {
    if (!issue || state === "sending") return;
    setState("sending");
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sentence, word, issue, note, shown }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || "error");
      setState("sent");
    } catch {
      setState("error");
    }
  }

  if (state === "sent") {
    return <div role="status" style={{ fontSize: 12.5, color: "#3D7655", padding: "8px 0" }}>ขอบคุณที่ช่วยแจ้งนะ จะตรวจและแก้ให้เร็วที่สุด 🙏</div>;
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} style={{ border: 0, background: "none", padding: "6px 0", color: "#A08A8D", fontSize: 12, textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer" }}>
        เจอข้อมูลผิด? แจ้งเราได้
      </button>
    );
  }

  return (
    <div style={{ marginTop: 8, padding: 14, border: "1px solid #F3E4DE", borderRadius: 18, background: "#FFFBF8" }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#38262D", marginBottom: 9 }}>ข้อมูลส่วนไหนไม่ถูกต้อง?</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
        {issues.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={issue === id} onClick={() => setIssue(id)}
            style={{ border: `1px solid ${issue === id ? "#F04E72" : "#F0DFD9"}`, background: issue === id ? "#FFF0F2" : "#fff", color: issue === id ? "#E04166" : "#6F5B60", borderRadius: 999, padding: "6px 12px", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>
            {label}
          </button>
        ))}
      </div>
      <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 500))} rows={2} placeholder="ที่ถูกควรเป็นอะไร (ไม่บังคับ)"
        style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 10, padding: "9px 12px", border: "1px solid #F0DFD9", borderRadius: 14, fontSize: 13, resize: "vertical" }} />
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10 }}>
        <button type="button" onClick={send} disabled={!issue || state === "sending"}
          style={{ border: 0, borderRadius: 999, padding: "8px 16px", color: "#fff", background: "linear-gradient(105deg,#F34F73,#F77D8C)", fontSize: 13, fontWeight: 700, cursor: issue ? "pointer" : "default", opacity: issue ? 1 : 0.5 }}>
          {state === "sending" ? "กำลังส่ง…" : "ส่งรายงาน"}
        </button>
        <button type="button" onClick={() => { setOpen(false); setState("idle"); }} style={{ border: 0, background: "none", color: "#8C777B", fontSize: 13, cursor: "pointer" }}>ยกเลิก</button>
        {state === "error" && <span style={{ fontSize: 12, color: "#C2415D" }}>ส่งไม่สำเร็จ ลองใหม่อีกครั้งนะ</span>}
      </div>
    </div>
  );
}

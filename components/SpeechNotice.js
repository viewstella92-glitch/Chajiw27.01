"use client";

import React, { useEffect, useState } from "react";

// Shows once when the device has no Chinese voice, with how to add one.
export default function SpeechNotice() {
  const [kind, setKind] = useState(null);
  useEffect(() => {
    const on = (e) => setKind(e.detail || "no-voice");
    window.addEventListener("jz-speech-warning", on);
    return () => window.removeEventListener("jz-speech-warning", on);
  }, []);
  if (!kind) return null;

  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const how = /iPhone|iPad|Mac OS/i.test(ua) && /Mobile|iPad/i.test(ua)
    ? "iPhone/iPad: ตั้งค่า › การช่วยการเข้าถึง › เนื้อหาที่พูด › เสียง › จีน แล้วดาวน์โหลดเสียง"
    : /Android/i.test(ua)
      ? "Android: ตั้งค่า › ระบบ › ภาษา › เอาต์พุตการอ่านออกเสียง › Google › ติดตั้งข้อมูลเสียง › จีน (จีนกลาง)"
      : /Windows/i.test(ua)
        ? "Windows: Settings › Time & language › Speech › Add voices › Chinese (Simplified)"
        : /Mac OS/i.test(ua)
          ? "Mac: System Settings › Accessibility › Spoken Content › System Voice › Manage Voices › Chinese"
          : "เพิ่มเสียงภาษาจีนในการตั้งค่าการอ่านออกเสียงของเครื่อง";

  return (
    <div role="alert" style={{ position: "fixed", left: 12, right: 12, bottom: "calc(86px + env(safe-area-inset-bottom))", zIndex: 3000, maxWidth: 456, margin: "0 auto", padding: "14px 16px", borderRadius: 20, background: "#FFFDFB", border: "1px solid #F3E4DE", boxShadow: "0 12px 30px rgba(90,50,58,.18)", fontFamily: "'Noto Sans Thai', sans-serif", color: "#38262D" }}>
      <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
        <span aria-hidden="true" style={{ fontSize: 22 }}>🔇</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <strong style={{ fontSize: 14 }}>{kind === "unsupported" ? "เบราว์เซอร์นี้เล่นเสียงไม่ได้" : String(kind).startsWith("error") ? "เล่นเสียงไม่สำเร็จ" : "เครื่องนี้ยังไม่มีเสียงภาษาจีน"}</strong>
          <div style={{ fontSize: 12.5, color: "#7A666B", marginTop: 3, lineHeight: 1.6 }}>
            {kind === "unsupported" ? "ลองเปิดด้วย Chrome หรือ Safari เวอร์ชันล่าสุด"
              : String(kind).startsWith("error") ? <>ลองเพิ่มเสียงในเครื่อง แล้วกดใหม่อีกครั้ง ({String(kind).slice(6)}) · {how}</>
              : <>เสียงอาจเพี้ยนหรือไม่ดัง วิธีเพิ่มเสียง: {how}</>}
          </div>
        </div>
        <button type="button" onClick={() => setKind(null)} aria-label="ปิด" style={{ border: 0, background: "none", fontSize: 18, color: "#8C777B", cursor: "pointer" }}>✕</button>
      </div>
    </div>
  );
}

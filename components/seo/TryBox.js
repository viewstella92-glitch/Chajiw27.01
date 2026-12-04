"use client";

import React, { useState } from "react";
import { C } from "../../lib/theme";

// "Paste your own sentence": sends the visitor to the main app with the
// sentence filled in (/?s=...). The app's own AI quota and cache then apply,
// so this page never calls AI by itself.
export default function TryBox({ placeholder = "วางประโยคจีนของคุณที่นี่ เช่น 我喜欢学习汉语" }) {
  const [text, setText] = useState("");
  const clean = text.trim().slice(0, 200);
  const ok = /\p{Script=Han}/u.test(clean);

  function go(e) {
    e.preventDefault();
    if (!ok) return;
    window.location.href = "/?s=" + encodeURIComponent(clean) + "&utm_source=seo";
  }

  return (
    <form onSubmit={go} style={{ display: "grid", gap: 10 }}>
      <label htmlFor="try" style={{ fontWeight: 700, color: C.ink, fontSize: 16 }}>
        ลองแตกประโยคของคุณเอง
      </label>
      <textarea
        id="try"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        rows={2}
        maxLength={200}
        style={{
          width: "100%",
          boxSizing: "border-box",
          border: `1.5px solid ${C.cardEdge}`,
          borderRadius: 16,
          padding: "12px 14px",
          font: "500 18px 'Noto Serif SC','Noto Sans Thai',sans-serif",
          color: C.ink,
          background: "#fff",
          resize: "vertical",
        }}
      />
      <button
        type="submit"
        disabled={!ok}
        style={{
          minHeight: 50,
          border: 0,
          borderRadius: 999,
          background: ok ? C.seal : C.faint,
          color: "#fff",
          font: "700 16px 'Noto Sans Thai',sans-serif",
          cursor: ok ? "pointer" : "default",
        }}
      >
        แตกประโยคเลย ✨
      </button>
      <p style={{ margin: 0, fontSize: 13, color: C.inkSoft }}>ฟรี ไม่ต้องสมัคร ได้ทั้งคำแปล พินอิน และหน้าที่ของแต่ละคำ</p>
    </form>
  );
}

import React from "react";
import Link from "next/link";
import { C, cardStyle } from "../../lib/theme";
import TryBox from "./TryBox";

// Shared frame for the public SEO pages. Server component: no AI, no client
// data loading, so Google sees the full content in the HTML.
export function Card({ title, children }) {
  return (
    <section style={cardStyle({ padding: "18px 18px 20px", display: "grid", gap: 12 })}>
      {title ? <h2 style={{ margin: 0, fontSize: 18, color: C.ink }}>{title}</h2> : null}
      {children}
    </section>
  );
}

export function WordChip({ href, hanzi, pinyin, meaning }) {
  return (
    <Link
      href={href}
      style={{
        display: "grid",
        gap: 2,
        padding: "10px 12px",
        borderRadius: 14,
        border: `1px solid ${C.cardEdge}`,
        background: C.parchment,
        textDecoration: "none",
        color: C.ink,
      }}
    >
      <span style={{ fontFamily: "'Noto Serif SC',serif", fontSize: 20, fontWeight: 700 }}>{hanzi}</span>
      {pinyin ? <span style={{ fontSize: 13, color: C.sealDeep }}>{pinyin}</span> : null}
      {meaning ? <span style={{ fontSize: 13, color: C.inkSoft }}>{meaning}</span> : null}
    </Link>
  );
}

export default function SeoShell({ children, jsonLd }) {
  return (
    <div style={{ minHeight: "100vh", background: C.parchment, fontFamily: "'Noto Sans Thai','Inter',sans-serif", color: C.ink }}>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} /> : null}
      <header style={{ maxWidth: 720, margin: "0 auto", padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none", color: C.ink, fontWeight: 800, fontSize: 20 }}>
          <img src="/mascot/juju-welcome-sm.webp" alt="" width={36} height={36} style={{ borderRadius: 12 }} />
          Ahayo
        </Link>
        <Link href="/" style={{ fontSize: 14, fontWeight: 700, color: C.sealDeep, textDecoration: "none" }}>
          เปิดแอพ →
        </Link>
      </header>
      <main style={{ maxWidth: 720, margin: "0 auto", padding: "4px 16px 40px", display: "grid", gap: 14 }}>
        {children}
        <Card>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <img src="/mascot/juju-think-sm.webp" alt="จูจู แพนด้าของ Ahayo" width={56} height={56} />
            <p style={{ margin: 0, color: C.inkSoft, fontSize: 14 }}>
              เจอประโยคจีนที่อ่านไม่ออก? วางลง Ahayo แล้วเข้าใจทุกคำในไม่กี่วินาที อธิบายเป็นภาษาไทย
            </p>
          </div>
          <TryBox />
        </Card>
      </main>
      <footer style={{ textAlign: "center", padding: "0 16px 28px", fontSize: 12, color: C.muted }}>
        Ahayo · เรียนภาษาจีนด้วยการแตกประโยค · ข้อมูลตัวอักษรจาก Make Me a Hanzi และ CC-CEDICT
      </footer>
    </div>
  );
}

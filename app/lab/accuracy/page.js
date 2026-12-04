"use client";

// Accuracy test page — open /lab/accuracy on a preview deployment and press a
// button. Segmentation calls the AI in small batches; pinyin needs no AI.
import { useState } from "react";

const box = { border: "1px solid #e5e0d8", borderRadius: 12, padding: 14, background: "#fff", marginBottom: 12 };
const btn = { padding: "10px 16px", borderRadius: 10, border: "none", background: "#F75876", color: "#fff", fontWeight: 700, cursor: "pointer", marginRight: 8 };

function pct(a, b) {
  return b ? Math.round((a / b) * 100) : 0;
}

export default function AccuracyLab() {
  const [seg, setSeg] = useState([]);
  const [segRunning, setSegRunning] = useState(false);
  const [segTotal, setSegTotal] = useState(0);
  const [py, setPy] = useState(null);
  const [error, setError] = useState("");

  async function runSeg() {
    setSegRunning(true);
    setSeg([]);
    setError("");
    let from = 0;
    try {
      while (from !== null) {
        // Groq's free plan allows about 8,000 tokens a minute, so the test
        // runs 2 sentences at a time with a pause in between.
        if (from > 0) await new Promise((res) => setTimeout(res, 20000));
        const r = await fetch(`/api/accuracy?part=seg&from=${from}&n=2`);
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
        setSegTotal(data.total);
        setSeg((prev) => [...prev, ...data.results]);
        from = data.next;
      }
    } catch (e) {
      setError(String(e.message || e));
    }
    setSegRunning(false);
  }

  async function runPinyin() {
    setError("");
    try {
      const r = await fetch("/api/accuracy?part=pinyin");
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
      setPy(data);
    } catch (e) {
      setError(String(e.message || e));
    }
  }

  const segDone = seg.filter((x) => !x.failed);
  const segOk = segDone.filter((x) => x.ok).length;
  const traps = segDone.filter((x) => x.trap);
  const pyOk = py ? py.results.filter((x) => x.ok).length : 0;

  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: 16, fontFamily: "system-ui, sans-serif", color: "#2b2420", background: "#faf7f2", minHeight: "100vh" }}>
      <h1 style={{ fontSize: 22 }}>ทดสอบความแม่นยำ Ahayo</h1>
      <p style={{ color: "#6b625a", fontSize: 14 }}>
        ใช้ประโยคทดสอบที่ตรวจด้วยมือ การแยกคำใช้เวลาประมาณ 15 นาที (เว้นจังหวะไม่ให้ชนโควตา AI) ผลไม่ผ่าน cache เพื่อวัดคำตอบจริงของ AI ทุกครั้ง หน้านี้ใช้ได้เฉพาะลิงก์ทดสอบ (preview)
      </p>
      <div style={{ marginBottom: 16 }}>
        <button style={btn} onClick={runSeg} disabled={segRunning}>{segRunning ? `กำลังทดสอบ ${seg.length}/${segTotal || "…"}` : "ทดสอบการแยกคำ (ใช้ AI)"}</button>
        <button style={btn} onClick={runPinyin}>ทดสอบพินอิน (ไม่ใช้ AI)</button>
      </div>
      {error && <div style={{ ...box, borderColor: "#e57373", color: "#b71c1c" }}>เกิดข้อผิดพลาด: {error}</div>}

      {seg.length > 0 && (
        <section style={box}>
          <h2 style={{ fontSize: 18, margin: "0 0 6px" }}>การแยกคำ: {pct(segOk, segDone.length)}% ถูกทั้งประโยค</h2>
          <div style={{ fontSize: 14, color: "#6b625a" }}>
            ถูก {segOk} จาก {segDone.length} ประโยค · ประโยคหลอก (trap) ผ่าน {traps.filter((x) => x.ok).length}/{traps.length}
            {seg.length - segDone.length > 0 && ` · เรียก AI ไม่สำเร็จ ${seg.length - segDone.length}`}
          </div>
          {segDone.some((x) => x.tokensIn) && (
            <div style={{ fontSize: 14, color: "#6b625a", marginTop: 4 }}>
              token จริงต่อประโยค (เฉลี่ย): เข้า {Math.round(segDone.reduce((a, x) => a + (x.tokensIn || 0), 0) / segDone.length)} · ออก {Math.round(segDone.reduce((a, x) => a + (x.tokensOut || 0), 0) / segDone.length)}
            </div>
          )}
          {seg.filter((x) => !x.ok).map((x, i) => (
            <div key={i} style={{ borderTop: "1px solid #eee", marginTop: 8, paddingTop: 8, fontSize: 14 }}>
              <div style={{ fontSize: 17 }}>{x.sentence} {x.trap && <span style={{ fontSize: 12, color: "#F75876" }}>trap: {x.trap}</span>}</div>
              {x.got && <div>ได้: {x.got}{x.check === "repaired" ? " (ระบบเติมตัวอักษรที่ AI ตกหล่นให้แล้ว)" : ""}</div>}
              <div style={{ color: "#b71c1c" }}>{x.errors.map((e) => e.note).join(" · ")}</div>
            </div>
          ))}
        </section>
      )}

      {py && (
        <section style={box}>
          <h2 style={{ fontSize: 18, margin: "0 0 6px" }}>พินอิน: {pct(pyOk, py.total)}% ถูกทั้งประโยค</h2>
          <div style={{ fontSize: 14, color: "#6b625a" }}>ถูก {pyOk} จาก {py.total} ประโยค (เสียงเบาและ 一/不 นับเป็นคำเตือน ไม่นับผิด)</div>
          {py.results.filter((x) => !x.ok).map((x, i) => (
            <div key={i} style={{ borderTop: "1px solid #eee", marginTop: 8, paddingTop: 8, fontSize: 14 }}>
              <div style={{ fontSize: 17 }}>{x.sentence}</div>
              <div>ได้: {x.got}</div>
              <div style={{ color: "#b71c1c" }}>{x.errors.map((e) => e.note).join(" · ")}</div>
            </div>
          ))}
          {py.results.some((x) => x.soft?.length) && (
            <details style={{ marginTop: 8, fontSize: 13 }}>
              <summary>คำเตือนเสียงเบา / 一 不</summary>
              {py.results.filter((x) => x.soft?.length).map((x, i) => (
                <div key={i}>{x.sentence}: {x.soft.map((s) => `${s.ch} ${s.want}→${s.have}`).join(", ")}</div>
              ))}
            </details>
          )}
        </section>
      )}
    </main>
  );
}

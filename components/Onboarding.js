"use client";

import React, { useState } from "react";
import { GOALS, sentenceForDay } from "../lib/sentences";

// First-run welcome: meet Juju, pick a goal, start the first mission.
export default function Onboarding({ today, onDone }) {
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState("daily");
  const first = sentenceForDay(goal, today);

  function finish(startFirst) {
    try {
      localStorage.setItem("parseit:goal", goal);
      localStorage.setItem("parseit:onboarded", "1");
    } catch {}
    onDone(goal, startFirst ? first.hanzi : null);
  }

  return (
    <div className="jz-onboard" role="dialog" aria-modal="true" aria-label="ยินดีต้อนรับ">
      <div className="jz-onboard-dots" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} className={i === step ? "is-on" : ""} />)}</div>

      {step === 0 && (
        <div className="jz-onboard-step">
          <img src="/ahayo-popout.webp" alt="" className="is-hero" />
          <img src="/ahayo-wordmark.svg" alt="Ahayo" className="jz-onboard-brand" />
          <h2>สวัสดี! ฉันชื่อจูจู 🐼</h2>
          <p>มาแกะประโยคจีนด้วยกัน แล้วรอฟังเสียง "อ๋อ!" ในหัวนะ</p>
          <ul className="jz-onboard-points">
            <li><span>🔍</span><div><b>แกะประโยค</b><small>รู้ความหมาย พินอิน และหน้าที่ของทุกคำ</small></div></li>
            <li><span>⭐</span><div><b>เก็บคำที่อยากจำ</b><small>ระบบเตือนให้ทบทวนตอนที่ใกล้จะลืม</small></div></li>
            <li><span>⏱️</span><div><b>วันละ 3 นาที</b><small>ภารกิจสั้น ๆ ทำได้ทุกวัน</small></div></li>
          </ul>
          <button type="button" className="jz-save-all" onClick={() => setStep(1)}>เริ่มเลย</button>
        </div>
      )}

      {step === 1 && (
        <div className="jz-onboard-step">
          <img src="/mascot/juju-think.webp" alt="" className="is-small" />
          <h2>อยากใช้ภาษาจีนทำอะไร?</h2>
          <p>จูจูจะเลือกประโยคประจำวันให้ตรงกับเป้าหมาย</p>
          <div className="jz-goal-grid" role="radiogroup" aria-label="เป้าหมายการเรียน">
            {GOALS.map((g) => (
              <button key={g.id} type="button" role="radio" aria-checked={goal === g.id} className={goal === g.id ? "is-on" : ""} onClick={() => setGoal(g.id)}>
                <span aria-hidden="true">{g.icon}</span><b>{g.label}</b><small>{g.desc}</small>
              </button>
            ))}
          </div>
          <button type="button" className="jz-save-all" onClick={() => setStep(2)}>ต่อไป</button>
          <button type="button" className="jz-onboard-back" onClick={() => setStep(0)}>ย้อนกลับ</button>
        </div>
      )}

      {step === 2 && (
        <div className="jz-onboard-step">
          <img src="/mascot/juju-cheer.webp" alt="" className="is-small" />
          <h2>พร้อมแล้ว! ลองประโยคแรกกัน</h2>
          <div className="jz-onboard-sentence">
            <b lang="zh">{first.hanzi}</b>
            <small>{first.pinyin}</small>
            <small>{first.thai}</small>
          </div>
          <p>กดแกะประโยคนี้ แล้วแตะที่คำเพื่อดูรายละเอียด</p>
          <button type="button" className="jz-save-all" onClick={() => finish(true)}>แกะประโยคแรก ✨</button>
          <button type="button" className="jz-onboard-back" onClick={() => finish(false)}>ไว้ก่อน ไปหน้าแรก</button>
        </div>
      )}
    </div>
  );
}

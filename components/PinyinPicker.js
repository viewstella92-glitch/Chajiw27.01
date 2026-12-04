"use client";

import React, { useEffect, useRef, useState } from "react";

// Type pinyin, then pick a Chinese candidate with the keyboard like a normal
// input method: ← → (or ↑ ↓) to move, Enter or Space to pick, 1–9 to pick by
// number, Esc to clear, Backspace on an empty box deletes the last character.
export default function PinyinPicker({ value, onChange, candidates, loading, error, onPick, onBackspaceEmpty }) {
  const [sel, setSel] = useState(0);
  const inputRef = useRef(null);
  const list = Array.isArray(candidates) ? candidates.slice(0, 9) : [];

  useEffect(() => { setSel(0); }, [candidates]);
  useEffect(() => { inputRef.current?.focus(); }, []);

  function pick(i) {
    const text = list[i];
    if (!text) return;
    onPick(text);
    setSel(0);
    inputRef.current?.focus();
  }

  function onKeyDown(e) {
    if (e.nativeEvent.isComposing) return;
    const n = list.length;
    if (n && (e.key === "ArrowRight" || e.key === "ArrowDown")) { e.preventDefault(); setSel((s) => (s + 1) % n); return; }
    if (n && (e.key === "ArrowLeft" || e.key === "ArrowUp")) { e.preventDefault(); setSel((s) => (s - 1 + n) % n); return; }
    if (n && (e.key === "Enter" || (e.key === " " && value.trim()))) { e.preventDefault(); pick(sel); return; }
    if (n && /^[1-9]$/.test(e.key)) { e.preventDefault(); pick(Number(e.key) - 1); return; }
    if (e.key === "Escape") { e.preventDefault(); onChange(""); return; }
    if (e.key === "Backspace" && !value && onBackspaceEmpty) { e.preventDefault(); onBackspaceEmpty(); }
  }

  return (
    <div className="juzi-pinyin-inline jz-pinyin">
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^a-zA-ZüÜāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ\s']/g, "").toLowerCase())}
        onKeyDown={onKeyDown}
        placeholder="ลองพิมพ์ เช่น ni hao หรือ wo xihuan"
        aria-label="พิมพ์พินอิน"
        autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
        role="combobox" aria-expanded={list.length > 0} aria-controls="jz-pinyin-list"
        aria-activedescendant={list.length ? `jz-pinyin-opt-${sel}` : undefined}
      />
      <div id="jz-pinyin-list" role="listbox" aria-label="ตัวเลือกภาษาจีน" className="jz-pinyin-list">
        {list.map((v, i) => (
          <button key={v + i} id={`jz-pinyin-opt-${i}`} type="button" role="option" aria-selected={i === sel}
            className={i === sel ? "is-sel" : ""} onMouseEnter={() => setSel(i)} onClick={() => pick(i)}>
            <small>{i + 1}</small>{v}
          </button>
        ))}
      </div>
      {loading && <small className="jz-pinyin-note">กำลังค้นหา…</small>}
      {error && !loading && <small className="jz-pinyin-note">{error}</small>}
      {list.length > 0 && <small className="jz-pinyin-hint">← → เลือก · Enter/Space ใส่คำ · 1–9 เลือกเร็ว · Esc ล้าง</small>}
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";
import { accountInfo, sendEmailLink, continueWithGoogle, signOut } from "../lib/auth";
import { supabase } from "../lib/supabase-browser";
import { accessToken } from "../lib/auth";

// Shown only after Google sign-in is set up in Supabase (set NEXT_PUBLIC_GOOGLE_AUTH=1).
const GOOGLE_ON = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "1";

// Settings card: shows whether progress is tied to an account and lets the
// person attach an email or Google, sign out, or delete the account.
export default function AccountCard() {
  const [info, setInfo] = useState({ state: "loading" });
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = () => accountInfo().then(setInfo).catch(() => setInfo({ state: "none" }));
  useEffect(() => {
    refresh();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange(() => refresh());
    return () => data?.subscription?.unsubscribe();
  }, []);

  const run = async (fn) => {
    setBusy(true); setMsg("");
    try { const r = await fn(); if (r?.message) setMsg(r.message); } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!window.confirm("ลบบัญชีและข้อมูลที่บันทึกออนไลน์ทั้งหมดถาวรหรือไม่? ย้อนกลับไม่ได้")) return;
    setBusy(true);
    try {
      const res = await fetch("/api/account/delete", { method: "POST", headers: { authorization: "Bearer " + (await accessToken()) } });
      if (!res.ok) throw new Error();
      await signOut();
      try { Object.keys(localStorage).filter((k) => k.startsWith("parseit")).forEach((k) => localStorage.removeItem(k)); } catch {}
      window.location.replace("/");
    } catch { setMsg("ลบบัญชีไม่สำเร็จ ลองใหม่อีกครั้ง"); setBusy(false); }
  };

  if (info.state === "loading" || info.state === "none") {
    return (
      <section className="jz-set-card">
        <h3>👤 บัญชี</h3>
        <p>{info.state === "loading" ? "กำลังตรวจสอบ…" : "ตอนนี้บันทึกในเครื่องนี้เท่านั้น"}</p>
      </section>
    );
  }

  return (
    <section className="jz-set-card">
      <h3>👤 บัญชี</h3>
      {info.state === "guest" ? (
        <>
          <p>ตอนนี้ใช้แบบผู้เยี่ยมชม ถ้าล้างข้อมูลเบราว์เซอร์หรือเปลี่ยนเครื่อง ความคืบหน้าจะหาย ผูกอีเมลเพื่อเก็บไว้</p>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="อีเมลของคุณ" autoComplete="email"
            style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd", margin: "6px 0", boxSizing: "border-box" }} />
          <button type="button" className="jz-set-row" disabled={busy || !email} onClick={() => run(() => sendEmailLink(email))}>ส่งลิงก์ยืนยันทางอีเมล <span>›</span></button>
          {GOOGLE_ON && <button type="button" className="jz-set-row" disabled={busy} onClick={() => run(continueWithGoogle)}>ต่อด้วย Google <span>›</span></button>}
        </>
      ) : (
        <>
          <p>เข้าสู่ระบบแล้ว{info.email ? `: ${info.email}` : ""} ความคืบหน้าถูกบันทึกกับบัญชีนี้</p>
          <button type="button" className="jz-set-row" disabled={busy} onClick={() => run(async () => { await signOut(); window.location.replace("/"); })}>ออกจากระบบ <span>›</span></button>
        </>
      )}
      <button type="button" className="jz-set-row is-danger" disabled={busy} onClick={remove}>ลบบัญชีและข้อมูลออนไลน์ <span>›</span></button>
      {msg && <p role="status">{msg}</p>}
    </section>
  );
}

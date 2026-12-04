import React from "react";
import { notFound } from "next/navigation";
import SeoShell, { Card, WordChip } from "../../../components/seo/SeoShell";
import { getCharPage, SITE_URL, BRAND } from "../../../lib/seo";
import { C } from "../../../lib/theme";

// Public character page, e.g. /zi/我. Verified data only (Make Me a Hanzi +
// HSK list); indexable only when its Thai gloss has been reviewed.
export const dynamic = "force-dynamic";

function decode(param) {
  try {
    return decodeURIComponent(param);
  } catch {
    return param;
  }
}

export async function generateMetadata({ params }) {
  const data = await getCharPage(decode(params.char));
  if (!data) return { title: `ไม่พบตัวอักษรนี้ | ${BRAND}`, robots: { index: false } };
  const meaning = data.meaning?.th || data.meaning?.en || "";
  const title = `${data.hanzi} อ่านว่า ${data.pinyin} แปลว่าอะไร ส่วนประกอบและที่มา | ${BRAND}`;
  const description = `ตัวอักษรจีน ${data.hanzi} (${data.pinyin})${meaning ? ` แปลว่า ${meaning}` : ""} ดูส่วนประกอบ ที่มาของตัวอักษร และคำศัพท์ที่ใช้ตัวนี้`;
  const url = `${SITE_URL}/zi/${encodeURIComponent(data.hanzi)}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: data.indexable ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title, description, url, type: "article", locale: "th_TH", siteName: BRAND },
    twitter: { card: "summary", title, description },
  };
}

const ROLE = { meaning: "บอกความหมาย", sound: "บอกเสียง" };

export default async function CharPage({ params }) {
  const data = await getCharPage(decode(params.char));
  if (!data) notFound();
  const meaningTh = data.meaning?.th || "";
  const meaningEn = data.meaning?.en || "";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    name: data.hanzi,
    alternateName: data.pinyin,
    description: meaningTh || meaningEn,
    inLanguage: "zh",
    url: `${SITE_URL}/zi/${encodeURIComponent(data.hanzi)}`,
  };

  return (
    <SeoShell jsonLd={jsonLd}>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: "'Noto Serif SC',serif", fontSize: 72, lineHeight: 1.05 }}>{data.hanzi}</h1>
            <div style={{ fontSize: 22, color: C.sealDeep, fontWeight: 600, marginTop: 6 }}>
              {data.pinyin}
              {data.readings?.length > 1 ? <span style={{ fontSize: 14, color: C.inkSoft, fontWeight: 500 }}> · อ่านได้หลายเสียง: {data.readings.join(", ")}</span> : null}
            </div>
          </div>
          {data.hsk ? (
            <span style={{ fontSize: 13, fontWeight: 700, color: C.indigo, background: "#EEF5FC", borderRadius: 999, padding: "6px 10px", whiteSpace: "nowrap" }}>
              {data.hsk}
            </span>
          ) : null}
        </div>
        <p style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          {data.hanzi} แปลว่า {meaningTh || meaningEn}
        </p>
        {meaningTh && meaningEn ? <p style={{ margin: 0, fontSize: 14, color: C.inkSoft }}>English: {meaningEn}</p> : null}
      </Card>

      {data.how || data.parts?.length ? (
        <Card title={`ตัวอักษร ${data.hanzi} มาจากอะไร`}>
          {data.how ? (
            <div style={{ display: "grid", gap: 4 }}>
              <strong>{data.how.title}</strong>
              {data.how.text ? <p style={{ margin: 0 }}>{data.how.text}</p> : null}
              {data.how.tip ? <p style={{ margin: 0, fontSize: 13, color: C.inkSoft }}>{data.how.tip}</p> : null}
            </div>
          ) : null}
          {data.parts?.length ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: 10 }}>
              {data.parts.map((p) => (
                <WordChip
                  key={p.hanzi}
                  href={`/zi/${encodeURIComponent(p.hanzi)}`}
                  hanzi={p.hanzi}
                  pinyin={[p.pinyin, ROLE[p.role]].filter(Boolean).join(" · ")}
                  meaning={p.meaning?.th || p.meaning?.en || ""}
                />
              ))}
            </div>
          ) : null}
        </Card>
      ) : null}

      {data.words?.length ? (
        <Card title={`คำศัพท์ที่ใช้ตัว ${data.hanzi}`}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 10 }}>
            {data.words.map((w) => (
              <WordChip key={w.hanzi} href={`/ci/${encodeURIComponent(w.hanzi)}`} hanzi={w.hanzi} pinyin={w.pinyin} meaning={w.th || w.en} />
            ))}
          </div>
        </Card>
      ) : null}
    </SeoShell>
  );
}

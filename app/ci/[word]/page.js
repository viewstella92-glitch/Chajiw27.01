import React from "react";
import { notFound } from "next/navigation";
import SeoShell, { Card, WordChip } from "../../../components/seo/SeoShell";
import { getWordPage, SITE_URL, BRAND } from "../../../lib/seo";
import { C } from "../../../lib/theme";

// Public word page, e.g. /ci/喜欢. Rendered on the server from verified data;
// indexable only when its Thai gloss has been reviewed (see SEO.md).
export const dynamic = "force-dynamic";

function decode(param) {
  try {
    return decodeURIComponent(param);
  } catch {
    return param;
  }
}

export async function generateMetadata({ params }) {
  const data = await getWordPage(decode(params.word));
  if (!data) return { title: `ไม่พบคำนี้ | ${BRAND}`, robots: { index: false } };
  const meaning = data.th || data.en;
  const title = `${data.hanzi} แปลว่าอะไร อ่านว่า ${data.pinyin} | ${BRAND}`;
  const description = `${data.hanzi} (${data.pinyin}) แปลว่า ${meaning}${data.hsk ? ` · คำศัพท์ ${data.hsk}` : ""} ดูความหมายแต่ละตัวอักษร คำที่เกี่ยวข้อง และลองแตกประโยคจีนของคุณเองฟรี`;
  const url = `${SITE_URL}/ci/${encodeURIComponent(data.hanzi)}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: data.indexable ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title, description, url, type: "article", locale: "th_TH", siteName: BRAND },
    twitter: { card: "summary", title, description },
  };
}

export default async function WordPage({ params }) {
  const data = await getWordPage(decode(params.word));
  if (!data) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    name: data.hanzi,
    alternateName: data.pinyin,
    description: data.th || data.en,
    inLanguage: "zh",
    url: `${SITE_URL}/ci/${encodeURIComponent(data.hanzi)}`,
  };

  return (
    <SeoShell jsonLd={jsonLd}>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: "'Noto Serif SC',serif", fontSize: 56, lineHeight: 1.1 }}>{data.hanzi}</h1>
            <div style={{ fontSize: 22, color: C.sealDeep, fontWeight: 600, marginTop: 6 }}>{data.pinyin}</div>
          </div>
          {data.hsk ? (
            <span style={{ fontSize: 13, fontWeight: 700, color: C.indigo, background: "#EEF5FC", borderRadius: 999, padding: "6px 10px", whiteSpace: "nowrap" }}>
              {data.hsk}
            </span>
          ) : null}
        </div>
        <p style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          {data.hanzi} แปลว่า {data.th || data.en}
        </p>
        {data.th && data.en ? <p style={{ margin: 0, fontSize: 14, color: C.inkSoft }}>English: {data.en}</p> : null}
      </Card>

      {data.chars.length > 1 ? (
        <Card title={`${data.hanzi} ประกอบด้วยตัวอักษร`}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: 10 }}>
            {data.chars.map((c, i) => (
              <WordChip key={c.hanzi + i} href={`/zi/${encodeURIComponent(c.hanzi)}`} hanzi={c.hanzi} pinyin={c.pinyin} meaning={c.th} />
            ))}
          </div>
          <p style={{ margin: 0, fontSize: 13, color: C.inkSoft }}>แตะที่ตัวอักษรเพื่อดูว่าแต่ละตัวมาจากอะไร และจำง่ายๆ ได้อย่างไร</p>
        </Card>
      ) : (
        <Card>
          <WordChip href={`/zi/${encodeURIComponent(data.hanzi)}`} hanzi={data.hanzi} pinyin="ดูส่วนประกอบของตัวอักษรนี้ →" meaning="" />
        </Card>
      )}

      {data.related.length ? (
        <Card title={`คำอื่นที่ใช้ตัวอักษรใน ${data.hanzi}`}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 10 }}>
            {data.related.map((w) => (
              <WordChip key={w.hanzi} href={`/ci/${encodeURIComponent(w.hanzi)}`} hanzi={w.hanzi} pinyin={w.pinyin} meaning={w.th || w.en} />
            ))}
          </div>
        </Card>
      ) : null}
    </SeoShell>
  );
}

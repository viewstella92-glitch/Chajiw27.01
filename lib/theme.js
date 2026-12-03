// Juzi visual system — vivid, playful editorial learning identity.
export const C = {
  ink: "#1D3036",
  inkSoft: "#5B7076",
  parchment: "#F7F8F4",
  parchmentDeep: "#E8F2EE",
  card: "#FFFFFF",
  cardEdge: "#DCE8E4",
  seal: "#176B67",
  sealDeep: "#10534F",
  gold: "#F08A68",
  jade: "#68A985",
  indigo: "#6879C8",
  plum: "#A17BC1",
  muted: "#809398",
  faint: "#B3C1C2",
};

export const PATTERN_TAGS = [
  "SVO พื้นฐาน",
  "ใช้ 把",
  "ใช้ 被",
  "是...的",
  "กริยาเรียงซ้อน",
  "ประโยคคำถาม",
  "ประโยคเปรียบเทียบ",
  "โครงสร้างเวลา/การคงอยู่",
  "อื่นๆ",
];

export function cardStyle(extra = {}) {
  return {
    background: C.card,
    border: `1px solid ${C.cardEdge}`,
    borderRadius: "22px",
    boxShadow: "0 12px 34px rgba(35, 73, 67, 0.075)",
    ...extra,
  };
}

export function sealButtonStyle(active, extra = {}) {
  return {
    background: active ? C.seal : C.card,
    color: active ? "#FFFFFF" : C.ink,
    border: `1px solid ${active ? C.sealDeep : C.cardEdge}`,
    borderRadius: "14px",
    fontWeight: 650,
    cursor: "pointer",
    ...extra,
  };
}

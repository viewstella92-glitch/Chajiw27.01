// Juzi visual system — modern Chinese learning, calm and editorial.
export const C = {
  ink: "#202C2B",
  inkSoft: "#586966",
  parchment: "#F8F7F2",
  parchmentDeep: "#E9EFEB",
  card: "#FFFFFF",
  cardEdge: "#E1E9E5",
  seal: "#176B68",
  sealDeep: "#105653",
  gold: "#D98270",
  jade: "#438A73",
  indigo: "#527D91",
  plum: "#7B6A91",
  muted: "#81918C",
  faint: "#AAB8B2",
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
    borderRadius: "16px",
    boxShadow: "0 8px 28px rgba(31, 65, 57, 0.055)",
    ...extra,
  };
}

export function sealButtonStyle(active, extra = {}) {
  return {
    background: active ? C.seal : C.card,
    color: active ? "#FFFFFF" : C.ink,
    border: `1px solid ${active ? C.sealDeep : C.cardEdge}`,
    borderRadius: "12px",
    fontWeight: 600,
    cursor: "pointer",
    ...extra,
  };
}

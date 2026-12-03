// Juzi visual system — warm illustrated learning identity, sampled from the approved mockup.
export const C = {
  ink: "#38262D",
  inkSoft: "#8C777B",
  parchment: "#FFF8F2",
  parchmentDeep: "#FFF0E6",
  card: "#FFFEFC",
  cardEdge: "#F2E4DE",
  seal: "#F75876",
  sealDeep: "#E74769",
  gold: "#F4A35D",
  jade: "#8EB65D",
  indigo: "#5797D8",
  plum: "#B28AC4",
  muted: "#A18C92",
  faint: "#CDBFC0",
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
    boxShadow: "0 8px 24px rgba(115, 76, 78, 0.055)",
    ...extra,
  };
}

export function sealButtonStyle(active, extra = {}) {
  return {
    background: active ? C.seal : C.card,
    color: active ? "#FFFFFF" : C.ink,
    border: `1px solid ${active ? C.sealDeep : C.cardEdge}`,
    borderRadius: "999px",
    fontWeight: 700,
    cursor: "pointer",
    ...extra,
  };
}

"use client";

import React from "react";

// JuJu (句句) pose art lives in /public/mascot. Each pose has a full-size
// (384px) and a small (96px) version; the small one is used for icons.
export const JUJU_POSES = {
  welcome: "ยินดีต้อนรับ",
  learn: "เรียนรู้",
  cheer: "สู้ ๆ",
  think: "คิด",
  listen: "ฟังเสียง",
  success: "เก่งมาก",
  award: "รางวัล",
  review: "ทบทวน",
  practice: "ฝึกฝน",
};

// Older pose names used around the app, mapped onto the new art.
const ALIASES = {
  home: "welcome",
  analyze: "think",
  vocabulary: "learn",
  progress: "award",
  listening: "listen",
  empty: "think",
  happy: "success",
  thinking: "think",
  cheering: "cheer",
  encouraging: "cheer",
};

export function jujuSrc(pose = "welcome", small = false) {
  const key = JUJU_POSES[pose] ? pose : ALIASES[pose] || "welcome";
  return `/mascot/juju-${key}${small ? "-sm" : ""}.webp`;
}

export default function JuziMascot({ pose = "welcome", size = 28, className = "", decorative = true, style }) {
  const key = JUJU_POSES[pose] ? pose : ALIASES[pose] || "welcome";
  return (
    <img
      src={jujuSrc(key, size <= 64)}
      alt={decorative ? "" : `จูจู ${JUJU_POSES[key]}`}
      aria-hidden={decorative ? true : undefined}
      className={`juzi-mascot-icon ${className}`.trim()}
      width={size}
      height={size}
      draggable={false}
      loading="lazy"
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        flex: "0 0 auto",
        display: "inline-block",
        verticalAlign: "middle",
        filter: "drop-shadow(0 1px 2px rgba(91,58,58,.10))",
        ...style,
      }}
    />
  );
}

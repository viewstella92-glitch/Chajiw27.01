"use client";

import React from "react";
import {
  House, ScanSearch, BookOpen, Layers3, PencilLine, ChartNoAxesColumnIncreasing,
  Headphones, Sparkles, CircleHelp, type LucideIcon,
} from "lucide-react";

const POSES: Record<string, { Icon: LucideIcon; label: string; tint: string }> = {
  home: { Icon: House, label: "หน้าแรก", tint: "#FDE6E9" },
  analyze: { Icon: ScanSearch, label: "แกะประโยค", tint: "#FCE9D9" },
  vocabulary: { Icon: BookOpen, label: "คลังคำศัพท์", tint: "#F8E8D7" },
  review: { Icon: Layers3, label: "ทบทวน", tint: "#EDE8F8" },
  practice: { Icon: PencilLine, label: "แบบฝึกหัด", tint: "#E6EFFB" },
  progress: { Icon: ChartNoAxesColumnIncreasing, label: "ความก้าวหน้า", tint: "#EAF1DF" },
  listening: { Icon: Headphones, label: "ฟัง", tint: "#E5F1F3" },
  success: { Icon: Sparkles, label: "สำเร็จ", tint: "#FFF0CF" },
  empty: { Icon: CircleHelp, label: "ยังไม่มีข้อมูล", tint: "#F2EAF0" },
};

type Props = {
  pose?: keyof typeof POSES;
  size?: number;
  className?: string;
  decorative?: boolean;
};

export default function JuziMascot({ pose = "home", size = 28, className = "", decorative = true }: Props) {
  const item = POSES[pose] || POSES.home;
  const Badge = item.Icon;
  const badgeSize = Math.max(11, Math.round(size * 0.39));

  return (
    <span
      className={`juzi-mascot-icon ${className}`.trim()}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : item.label}
      aria-hidden={decorative ? true : undefined}
      style={{
        position: "relative",
        display: "inline-flex",
        flex: "0 0 auto",
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
        verticalAlign: "middle",
        overflow: "visible",
      }}
    >
      <img
        src="/juzi-panda.webp"
        alt=""
        draggable={false}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
          display: "block",
          filter: "drop-shadow(0 1px 2px rgba(91,58,58,.10))",
        }}
      />
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          right: -size * 0.12,
          top: -size * 0.10,
          width: size * 0.48,
          height: size * 0.48,
          borderRadius: "50%",
          display: "grid",
          placeItems: "center",
          color: "#74545A",
          background: item.tint,
          border: "1.5px solid rgba(255,255,255,.96)",
          boxShadow: "0 1px 4px rgba(86,55,58,.12)",
        }}
      >
        <Badge size={badgeSize} strokeWidth={2.4} />
      </span>
    </span>
  );
}

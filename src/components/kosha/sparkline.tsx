"use client";

import { useId } from "react";

import type { Point } from "@/lib/types";

export function Sparkline({
  points,
  color,
  height = 40,
  threshold,
  className,
}: {
  points: Point[];
  color: string;
  height?: number;
  threshold?: number;
  className?: string;
}) {
  const id = useId();
  if (points.length < 2) return <div style={{ height }} className={className} />;
  const w = 300;
  const vals = points.map((p) => p.v);
  let min = Math.min(...vals);
  let max = Math.max(...vals, threshold ?? -Infinity);
  if (max - min < 0.2) {
    max += 0.1;
    min -= 0.1;
  }
  const pad = 3;
  const t0 = points[0].t;
  const span = points[points.length - 1].t - t0 || 1;
  const x = (t: number) => ((t - t0) / span) * w;
  const y = (v: number) => pad + (1 - (v - min) / (max - min)) * (height - pad * 2);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join("");
  const area = `${line}L${w},${height}L0,${height}Z`;

  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className={className} style={{ height, width: "100%" }} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.16" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {threshold !== undefined && (
        <line x1="0" x2={w} y1={y(threshold)} y2={y(threshold)} stroke="#B86E00" strokeOpacity=".45" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
      )}
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

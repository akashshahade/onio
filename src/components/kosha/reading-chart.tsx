"use client";

import { useId } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { METRICS, PROBES, fmt } from "@/lib/catalog";
import { downsample } from "@/lib/sim";
import type { Device, MetricKind, Point, Thresholds } from "@/lib/types";

export type Range = "1h" | "24h" | "7d";
export const RANGE_MS: Record<Range, number> = { "1h": 3600e3, "24h": 24 * 3600e3, "7d": 7 * 24 * 3600e3 };

const IDEAL: Partial<Record<MetricKind, [number, number]>> = { temperature: [25, 30], humidity: [65, 70] };

function tickFormat(range: Range) {
  return (t: number) =>
    range === "7d"
      ? new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
      : new Date(t).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function ReadingChart({
  device,
  kind,
  series,
  range,
  now,
  thresholds,
  height = 190,
}: {
  device: Device;
  kind: MetricKind;
  series: Record<string, Point[]>;
  range: Range;
  now: number;
  thresholds: Thresholds;
  height?: number;
}) {
  const gid = useId();
  const meta = METRICS[kind];
  const channels = device.channels.filter((c) => c.kind === kind);
  const from = now - RANGE_MS[range];
  const cols = channels.map((c) => downsample((series[c.id] ?? []).filter((p) => p.t >= from), 180));
  const rows = (cols[0] ?? []).map((p, i) => {
    const row: Record<string, number> = { t: p.t };
    channels.forEach((c, j) => {
      const v = cols[j][i]?.v;
      if (v !== undefined) row[c.id] = v;
    });
    return row;
  });

  const isOdour = kind === "h2s";
  const dataMax = Math.max(0, ...rows.flatMap((r) => channels.map((c) => r[c.id] ?? 0)));
  const showCritical = isOdour && dataMax > thresholds.h2sCritical * 0.6;
  const yDomain: [number | string, number | string] = isOdour
    ? [0, Math.ceil(Math.max(dataMax * 1.15, thresholds.h2sWatch * 1.25, showCritical ? thresholds.h2sCritical * 1.1 : 0) * 10) / 10]
    : ["auto", "auto"];
  const ideal = IDEAL[kind];

  if (!rows.length) {
    return (
      <div style={{ height }} className="flex items-center justify-center text-[12.5px] text-muted-foreground">
        Collecting data. The first readings appear within a minute.
      </div>
    );
  }

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={meta.colors[0]} stopOpacity={0.18} />
              <stop offset="100%" stopColor={meta.colors[0]} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#F0F0F0" />
          {ideal && <ReferenceArea y1={ideal[0]} y2={ideal[1]} fill="#3ECF8E" fillOpacity={0.08} ifOverflow="hidden" />}
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={["dataMin", "dataMax"]}
            tickFormatter={tickFormat(range)}
            tick={{ fontSize: 11, fill: "#A3A3A3" }}
            axisLine={false}
            tickLine={false}
            minTickGap={48}
            tickMargin={8}
          />
          <YAxis
            width={36}
            domain={yDomain}
            tick={{ fontSize: 11, fill: "#A3A3A3" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => (isOdour ? v.toFixed(1) : v.toFixed(0))}
          />
          {isOdour && (
            <ReferenceLine
              y={thresholds.h2sWatch}
              stroke="#B86E00"
              strokeDasharray="4 4"
              strokeOpacity={0.7}
              label={{ value: "Watch", position: "insideTopRight", fill: "#B86E00", fontSize: 10.5 }}
            />
          )}
          {showCritical && (
            <ReferenceLine
              y={thresholds.h2sCritical}
              stroke="#D92D20"
              strokeDasharray="4 4"
              strokeOpacity={0.7}
              label={{ value: "Spoilage", position: "insideTopRight", fill: "#D92D20", fontSize: 10.5 }}
            />
          )}
          <Tooltip
            cursor={{ stroke: "#D4D4D4", strokeWidth: 1 }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              return (
                <div className="min-w-[150px] rounded-lg border bg-background px-3 py-2 text-[12px] shadow-md">
                  <p className="mb-1 text-muted-foreground tabular">
                    {new Date(Number(label)).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false })}
                  </p>
                  {payload.map((p) => {
                    const ch = channels.find((c) => c.id === p.dataKey);
                    return (
                      <p key={String(p.dataKey)} className="flex items-center gap-2">
                        <span className="size-2 rounded-full" style={{ background: p.color }} />
                        <span className="flex-1 text-muted-foreground">{ch ? PROBES[ch.probe] : ""}</span>
                        <span className="font-medium text-ink tabular">
                          {fmt(kind, Number(p.value))} {meta.unit}
                        </span>
                      </p>
                    );
                  })}
                </div>
              );
            }}
          />
          {isOdour
            ? channels.map((c) => (
                <Area
                  key={c.id}
                  dataKey={c.id}
                  type="monotone"
                  stroke={meta.colors[0]}
                  strokeWidth={1.75}
                  fill={`url(#${gid})`}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
                  isAnimationActive={false}
                />
              ))
            : channels.map((c, i) => (
                <Line
                  key={c.id}
                  dataKey={c.id}
                  type="monotone"
                  stroke={meta.colors[i] ?? meta.colors[1]}
                  strokeWidth={i === 0 ? 2 : 1.75}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
                  isAnimationActive={false}
                />
              ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

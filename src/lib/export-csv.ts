import { METRICS, PROBES } from "./catalog";
import type { Channel, Device, Point } from "./types";

export function toDatetimeLocal(ts: number) {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDatetimeLocal(value: string) {
  const t = new Date(value).getTime();
  return Number.isFinite(t) ? t : NaN;
}

export function historyBounds(series: Record<string, Point[]>, now: number) {
  let min = now;
  let max = 0;
  for (const pts of Object.values(series)) {
    if (!pts.length) continue;
    min = Math.min(min, pts[0].t);
    max = Math.max(max, pts[pts.length - 1].t);
  }
  if (max === 0) return { min: now, max: now };
  return { min, max: Math.max(max, now) };
}

function valueAt(points: Point[] | undefined, t: number) {
  if (!points?.length) return undefined;
  let lo = 0;
  let hi = points.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid].t === t) return points[mid].v;
    if (points[mid].t < t) lo = mid + 1;
    else hi = mid - 1;
  }
  return undefined;
}

function csvCell(value: string | number | undefined) {
  if (value === undefined || value === "") return "";
  const s = String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function isoLocal(ts: number) {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  const offsetMin = -d.getTimezoneOffset();
  const sign = offsetMin >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMin);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

function channelHeader(ch: Channel) {
  const unit = METRICS[ch.kind].unit.replace("°", "").replace("%", "pct").toLowerCase();
  const metric = ch.kind === "h2s" ? "h2s" : ch.kind;
  return `${PROBES[ch.probe].toLowerCase()}_${metric}_${unit}`.replace(/_+/g, "_");
}

function slug(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "container";
}

function fileDate(ts: number) {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function countReadings(series: Record<string, Point[]>, channelIds: string[], from: number, to: number) {
  const times = new Set<number>();
  for (const id of channelIds) {
    for (const p of series[id] ?? []) {
      if (p.t >= from && p.t <= to) times.add(p.t);
    }
  }
  return times.size;
}

export function buildContainerCsv(opts: {
  device: Device;
  series: Record<string, Point[]>;
  channels: Channel[];
  from: number;
  to: number;
  containerName: string;
  variety: string;
}) {
  const { device, series, channels, from, to, containerName, variety } = opts;
  const times = new Set<number>();
  for (const ch of channels) {
    for (const p of series[ch.id] ?? []) {
      if (p.t >= from && p.t <= to) times.add(p.t);
    }
  }
  const stamps = [...times].sort((a, b) => a - b);
  const headers = ["timestamp", "container", "module_id", "variety", ...channels.map(channelHeader)];
  const rows = stamps.map((t) =>
    [isoLocal(t), containerName, device.id, variety, ...channels.map((ch) => {
      const v = valueAt(series[ch.id], t);
      return v === undefined ? "" : v.toFixed(METRICS[ch.kind].decimals);
    })]
      .map(csvCell)
      .join(","),
  );
  return { csv: [headers.join(","), ...rows].join("\r\n") + "\r\n", rows: stamps.length };
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function csvFilename(containerName: string, from: number, to: number) {
  return `onio-${slug(containerName)}-${fileDate(from)}-to-${fileDate(to)}.csv`;
}

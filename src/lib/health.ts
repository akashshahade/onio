import { fmt } from "./catalog";
import type { Device, Health, Point, Reason, Thresholds } from "./types";

export const OFFLINE_AFTER_MS = 5 * 60 * 1000;

export type Readings = Record<string, number>;

export function latestReadings(device: Device, series: Record<string, Point[]> | undefined): Readings {
  const out: Readings = {};
  for (const ch of device.channels) {
    const pts = series?.[ch.id];
    if (pts?.length) out[ch.id] = pts[pts.length - 1].v;
  }
  return out;
}

export function pick(device: Device, r: Readings, kind: Device["channels"][number]["kind"], probe?: string) {
  const ch = device.channels.find((c) => c.kind === kind && (!probe || c.probe === probe));
  return ch ? r[ch.id] : undefined;
}

/** Core-minus-top temperature: rot inside a pile shows up as a warm core. */
export function coreDelta(device: Device, r: Readings) {
  const core = pick(device, r, "temperature", "core");
  const top = pick(device, r, "temperature", "top");
  return core !== undefined && top !== undefined ? core - top : undefined;
}

export function baseline(points: Point[] | undefined, now: number) {
  if (!points?.length) return undefined;
  const from = now - 24 * 3600e3;
  const to = now - 6 * 3600e3;
  const win = points.filter((p) => p.t >= from && p.t <= to);
  if (!win.length) return undefined;
  return win.reduce((s, p) => s + p.v, 0) / win.length;
}

export function evaluate(device: Device, r: Readings, th: Thresholds, now: number, h2sBase?: number): Health {
  if (now - device.lastSeen > OFFLINE_AFTER_MS) {
    return { status: "offline", reasons: [{ code: "offline", text: "No data for over 5 minutes", level: "offline" }] };
  }
  const reasons: Reason[] = [];

  const h2s = pick(device, r, "h2s");
  if (h2s !== undefined) {
    const x = h2sBase ? ` · ${(h2s / h2sBase).toFixed(1)}× baseline` : "";
    if (h2s >= th.h2sCritical) reasons.push({ code: "h2s", text: `Spoilage odour · H₂S ${fmt("h2s", h2s)} ppm${x}`, level: "critical" });
    else if (h2s >= th.h2sWatch) reasons.push({ code: "h2s", text: `Odour rising · H₂S ${fmt("h2s", h2s)} ppm${x}`, level: "watch" });
  }

  const delta = coreDelta(device, r);
  if (delta !== undefined) {
    if (delta >= th.coreDeltaCritical) reasons.push({ code: "delta", text: `Core heating · ${delta.toFixed(1)} °C above top`, level: "critical" });
    else if (delta >= th.coreDeltaWatch) reasons.push({ code: "delta", text: `Core warming · ${delta.toFixed(1)} °C above top`, level: "watch" });
  }

  const rh = Math.max(pick(device, r, "humidity", "core") ?? 0, pick(device, r, "humidity", "top") ?? 0);
  if (rh) {
    if (rh >= th.rhCritical) reasons.push({ code: "rh-high", text: `Very humid · ${rh.toFixed(0)}% RH, mould risk`, level: "critical" });
    else if (rh >= th.rhHigh) reasons.push({ code: "rh-high", text: `Humid · ${rh.toFixed(0)}% RH, sprouting risk`, level: "watch" });
    else if (rh <= th.rhLow) reasons.push({ code: "rh-low", text: `Dry · ${rh.toFixed(0)}% RH, weight loss risk`, level: "watch" });
  }

  const temp = Math.max(pick(device, r, "temperature", "core") ?? 0, pick(device, r, "temperature", "top") ?? 0);
  if (temp) {
    if (temp >= th.tempCritical) reasons.push({ code: "temp-high", text: `Hot · ${temp.toFixed(1)} °C`, level: "critical" });
    else if (temp >= th.tempHigh) reasons.push({ code: "temp-high", text: `Warm · ${temp.toFixed(1)} °C`, level: "watch" });
    else if (temp <= th.tempLow) reasons.push({ code: "temp-low", text: `Cool · ${temp.toFixed(1)} °C, condensation risk`, level: "watch" });
  }

  const status = reasons.some((x) => x.level === "critical") ? "critical" : reasons.length ? "watch" : "healthy";
  reasons.sort((a, b) => (a.level === "critical" ? -1 : 0) - (b.level === "critical" ? -1 : 0));
  return { status, reasons };
}

import type { Channel, Device, Point } from "./types";

export const STEP_MS = 5 * 60 * 1000;
export const HISTORY_MS = 7 * 24 * 60 * 60 * 1000;
export const LIVE_MS = 5000;
const H = 60 * 60 * 1000;

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** -1 at 03:00, +1 at 15:00 local time. */
function diurnal(t: number) {
  const d = new Date(t);
  const h = d.getHours() + d.getMinutes() / 60;
  return Math.sin((2 * Math.PI * (h - 9)) / 24);
}

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
const bump = (t: number, at: number, width: number) => Math.exp(-(((t - at) / width) ** 2));

/** Deterministic "true" value of a channel at time t; noise is added by the caller. */
function model(device: Device, ch: Channel, t: number, anchor: number) {
  const off = ((device.seed % 7) - 3) * 0.08;
  const odour = device.profile === "odour";
  const h2sRise = odour ? sigmoid((t - (anchor - 2.6 * H)) / (0.75 * H)) : 0;
  const coreWarm = odour ? sigmoid((t - (anchor - 10 * H)) / (3 * H)) : 0;
  const humidBlip = device.profile === "steady" ? bump(t, anchor - 26 * H, 0.5 * H) : 0;

  switch (ch.kind) {
    case "temperature":
      return ch.probe === "core"
        ? 26.4 + off + 0.7 * diurnal(t - 3 * H) + 1.8 * coreWarm
        : 26.0 + off + 1.6 * diurnal(t);
    case "humidity":
      return ch.probe === "core"
        ? 68 + off * 4 - 1.2 * diurnal(t - 3 * H) + 4.5 * h2sRise + 6 * humidBlip
        : 66 + off * 4 - 3.5 * diurnal(t) + 2 * h2sRise + 10 * humidBlip;
    case "h2s":
      return 0.24 + 0.03 * diurnal(t) + 1.22 * h2sRise;
    case "co2":
      return 640 + 60 * diurnal(t) + 900 * h2sRise;
    case "nh3":
      return 0.6 + 0.1 * diurnal(t);
  }
}

const NOISE: Record<Channel["kind"], number> = { temperature: 0.08, humidity: 0.5, h2s: 0.025, co2: 12, nh3: 0.05 };

export function sample(device: Device, ch: Channel, t: number, anchor: number, rand: () => number) {
  const v = model(device, ch, t, anchor) + (rand() - 0.5) * 2 * NOISE[ch.kind];
  return Math.max(0.02, v);
}

export function generateHistory(device: Device, anchor: number) {
  const rand = rng(device.seed);
  const start = Math.max(anchor - HISTORY_MS, device.bootedAt);
  const out: Record<string, Point[]> = {};
  for (const ch of device.channels) {
    const pts: Point[] = [];
    for (let t = Math.ceil(start / STEP_MS) * STEP_MS; t <= anchor; t += STEP_MS) {
      pts.push({ t, v: sample(device, ch, t, anchor, rand) });
    }
    out[ch.id] = pts;
  }
  return out;
}

/** Keeps charts light: averages points into at most `max` buckets. */
export function downsample(points: Point[], max: number) {
  if (points.length <= max) return points;
  const size = points.length / max;
  const out: Point[] = [];
  for (let i = 0; i < max; i++) {
    const slice = points.slice(Math.floor(i * size), Math.floor((i + 1) * size));
    if (!slice.length) continue;
    out.push({ t: slice[slice.length - 1].t, v: slice.reduce((s, p) => s + p.v, 0) / slice.length });
  }
  return out;
}

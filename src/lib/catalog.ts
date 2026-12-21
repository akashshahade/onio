import { CloudFog, Droplets, Fan, FlaskConical, Lightbulb, Plug, Snowflake, Thermometer, Wind, type LucideIcon } from "lucide-react";

import type { ActuatorKind, Channel, MetricKind } from "./types";

/**
 * Registry that drives every card, chart and table. Adding a new sensor type
 * to a module only requires an entry here; the UI renders it automatically.
 */
export const METRICS: Record<
  MetricKind,
  { label: string; short: string; unit: string; decimals: number; icon: LucideIcon; colors: [string, string] }
> = {
  temperature: { label: "Temperature", short: "Temp", unit: "°C", decimals: 1, icon: Thermometer, colors: ["#171717", "#A3A3A3"] },
  humidity: { label: "Humidity", short: "RH", unit: "%", decimals: 0, icon: Droplets, colors: ["#24B47E", "#4ADE80"] },
  h2s: { label: "Odour (H₂S)", short: "H₂S", unit: "ppm", decimals: 2, icon: Wind, colors: ["#6B01C2", "#6B01C2"] },
  co2: { label: "Carbon dioxide", short: "CO₂", unit: "ppm", decimals: 0, icon: CloudFog, colors: ["#1C1C1C", "#A3A3A3"] },
  nh3: { label: "Ammonia", short: "NH₃", unit: "ppm", decimals: 1, icon: FlaskConical, colors: ["#24B47E", "#4ADE80"] },
};

export const PROBES = { core: "Core", top: "Top", air: "Air" } as const;

export const HARDWARE: Record<MetricKind, string> = { temperature: "SHT40", humidity: "SHT40", h2s: "MQ-136", co2: "SCD41", nh3: "MQ-137" };

export function signalQuality(rssi: number) {
  if (rssi >= -60) return { label: "Excellent", bars: 4 };
  if (rssi >= -67) return { label: "Good", bars: 3 };
  if (rssi >= -75) return { label: "Fair", bars: 2 };
  return { label: "Weak", bars: 1 };
}

export const ADVICE: Record<string, string> = {
  h2s: "Inspect the top 30 cm of the pile for soft, wet or foul-smelling bulbs and remove them before rot spreads.",
  delta: "Probe the centre of the pile. A warm core usually means rot or a blocked air path; loosen or re-stack if needed.",
  "rh-high": "Keep ventilation running and close vents during rain or early-morning fog.",
  "rh-low": "Reduce afternoon ventilation to limit weight loss.",
  "temp-high": "Ventilate at night when outside air is cooler. The cooling pad can help if humidity allows.",
  "temp-low": "Reduce night ventilation to avoid condensation on the bulbs.",
  offline: "Check the module's power adapter and Wi-Fi coverage near this container.",
};

export const ACTUATORS: Record<ActuatorKind, { label: string; short: string; icon: LucideIcon; purpose: string }> = {
  fan: { label: "Ventilation fan", short: "Fan", icon: Fan, purpose: "Moves air through the pile to remove moisture, heat and gases." },
  cooling: { label: "Cooling pad", short: "Cooling", icon: Snowflake, purpose: "Evaporative cooling on hot, dry afternoons. Adds humidity, so it is limited by RH." },
  uvc: { label: "UV-C lamp", short: "UV-C", icon: Lightbulb, purpose: "Surface disinfection cycles to slow mould and bacterial rot." },
  aux: { label: "Spare relay", short: "Aux", icon: Plug, purpose: "Free fourth channel for a siren, humidifier or extra fan." },
};

export const VARIETIES = ["Nashik red (Rabi)", "Bhima Super", "Bhima Shakti", "N-2-4-1", "Agrifound Light Red", "White onion"];

export function fmt(kind: MetricKind, v: number | undefined) {
  if (v === undefined || Number.isNaN(v)) return "—";
  return v.toFixed(METRICS[kind].decimals);
}

const ORDER: MetricKind[] = ["temperature", "humidity", "h2s", "co2", "nh3"];
const PROBE_ORDER: Channel["probe"][] = ["core", "air", "top"];

/** Groups a module's channels by metric, primary probe first. */
export function metricGroups(channels: Channel[]) {
  return ORDER.map((kind) => ({
    kind,
    channels: channels.filter((c) => c.kind === kind).sort((a, b) => PROBE_ORDER.indexOf(a.probe) - PROBE_ORDER.indexOf(b.probe)),
  })).filter((g) => g.channels.length);
}

/** One column per physical sensor: each SHT40 probe (temp + RH), then each gas sensor. */
export function sensorColumns(channels: Channel[]) {
  const cols: { key: string; probe: Channel["probe"]; main: Channel; sub?: Channel }[] = [];
  for (const probe of ["core", "top"] as const) {
    const t = channels.find((c) => c.probe === probe && c.kind === "temperature");
    const h = channels.find((c) => c.probe === probe && c.kind === "humidity");
    const main = t ?? h;
    if (main) cols.push({ key: probe, probe, main, sub: t && h ? h : undefined });
  }
  for (const c of channels.filter((x) => x.probe === "air")) cols.push({ key: c.id, probe: "air", main: c });
  return cols;
}

/** Bulk density of cured onions is ~0.65 t/m³; 1 ft³ = 0.0283 m³. */
export function capacityKg(dims: { l: number; w: number; h: number }) {
  return Math.round((dims.l * dims.w * dims.h * 0.0283168 * 650) / 50) * 50;
}

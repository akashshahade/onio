/**
 * Wire format between the Onio Node (ESP32) and the app.
 * Keep in sync with firmware/onio_node/onio_node.ino.
 */

export const RELAYS = ["fan", "cooling", "uvc", "aux"] as const;
export type RelayName = (typeof RELAYS)[number];

/** ESP32 -> POST /api/ingest */
export interface TelemetryPayload {
  id: string;
  fw: string;
  uptime: number;
  rssi: number;
  ip: string;
  /** Sensor 1 (e.g. core of the pile) */
  t1: number | null;
  rh1: number | null;
  /** Sensor 2 (e.g. near the top) */
  t2: number | null;
  rh2: number | null;
  h2s: number | null;
  h2s_raw: number | null;
  relays: Record<RelayName, boolean>;
  auto: Record<RelayName, boolean>;
}

/** App -> ESP32, returned in the /api/ingest response. */
export interface DeviceCommand {
  relays?: Partial<Record<RelayName, boolean | "auto">>;
  intervalSec?: number;
  rules?: {
    fanRhOn: number;
    fanRhOff: number;
    fanH2sOn: number;
    coolTempOn: number;
    coolTempOff: number;
    coolRhMax: number;
    uvcH2sOn: number;
    uvcCycleMin: number;
  };
}

export interface IngestResponse {
  ok: true;
  serverTime: number;
  command: DeviceCommand | null;
}

const num = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
const bools = (v: unknown) =>
  Object.fromEntries(RELAYS.map((r) => [r, typeof v === "object" && v !== null && (v as Record<string, unknown>)[r] === true])) as Record<RelayName, boolean>;

/** Validates untrusted JSON from a device. Returns null when the shape is wrong. */
export function parseTelemetry(body: unknown): TelemetryPayload | null {
  if (typeof body !== "object" || body === null) return null;
  const b = body as Record<string, unknown>;
  if (typeof b.id !== "string" || !/^[A-Z]{3}-\d{4}$/.test(b.id)) return null;
  return {
    id: b.id,
    fw: typeof b.fw === "string" ? b.fw.slice(0, 16) : "unknown",
    uptime: num(b.uptime, 0, 1e9) ?? 0,
    rssi: num(b.rssi, -120, 0) ?? -100,
    ip: typeof b.ip === "string" ? b.ip.slice(0, 45) : "",
    t1: num(b.t1, -40, 125),
    rh1: num(b.rh1, 0, 100),
    t2: num(b.t2, -40, 125),
    rh2: num(b.rh2, 0, 100),
    h2s: num(b.h2s, 0, 200),
    h2s_raw: num(b.h2s_raw, 0, 4095),
    relays: bools(b.relays),
    auto: bools(b.auto),
  };
}

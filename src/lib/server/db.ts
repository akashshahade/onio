import { timingSafeEqual } from "node:crypto";

import type { DeviceCommand, TelemetryPayload } from "@/lib/protocol";

/**
 * Temporary in-memory storage so the API works locally without a database.
 * Data is lost on restart and is not shared between serverless instances.
 * Replace each function body with Supabase calls (see supabase/schema.sql).
 */

interface Stored {
  latest: TelemetryPayload & { receivedAt: number };
  history: (TelemetryPayload & { receivedAt: number })[];
}

const g = globalThis as unknown as { __onio?: { devices: Map<string, Stored>; commands: Map<string, DeviceCommand> } };
const mem = (g.__onio ??= { devices: new Map(), commands: new Map() });
const MAX_HISTORY = 2000;

export async function saveReading(p: TelemetryPayload) {
  const row = { ...p, receivedAt: Date.now() };
  const cur = mem.devices.get(p.id);
  const history = [...(cur?.history ?? []), row].slice(-MAX_HISTORY);
  mem.devices.set(p.id, { latest: row, history });
}

export async function listLatest() {
  return [...mem.devices.values()].map((d) => d.latest);
}

export async function getHistory(id: string, sinceMs: number) {
  const history: Stored["history"] = mem.devices.get(id)?.history ?? [];
  return history.filter((r) => r.receivedAt >= sinceMs);
}

export async function queueCommand(id: string, cmd: DeviceCommand) {
  const prev = mem.commands.get(id) ?? {};
  mem.commands.set(id, { ...prev, ...cmd, relays: { ...prev.relays, ...cmd.relays } });
}

/** Commands are delivered once, on the device's next check-in. */
export async function takeCommand(id: string) {
  const cmd = mem.commands.get(id) ?? null;
  mem.commands.delete(id);
  return cmd;
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Device keys come from ONIO_DEVICE_KEYS="KSH-1042:key1,KSH-1043:key2".
 * Later: store a hashed key per device in the `devices` table.
 */
export function verifyDevice(id: string, key: string | null) {
  if (!key) return false;
  const pairs = (process.env.ONIO_DEVICE_KEYS ?? "").split(",").map((p) => p.trim().split(":"));
  const match = pairs.find(([d]) => d === id);
  if (match?.[1]) return safeEqual(match[1], key);
  // Local testing only: any device may use the dev key when no keys are configured.
  return process.env.NODE_ENV !== "production" && pairs.length <= 1 && !pairs[0]?.[0] && safeEqual("dev-key", key);
}

/** Dashboard -> API calls. Replace with Supabase Auth (admin role) later. */
export function verifyAdmin(token: string | null) {
  const expected = process.env.ONIO_ADMIN_TOKEN;
  if (!expected) return process.env.NODE_ENV !== "production";
  return !!token && safeEqual(expected, token);
}

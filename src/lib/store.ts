"use client";

import { useSyncExternalStore } from "react";

import { runAutomation } from "./automation";
import { setCurrentLang, translate, type TKey, type Vars } from "./i18n";
import { baseline, evaluate, latestReadings } from "./health";
import { DEFAULT_AUTOMATION, DEFAULT_HALLS, DEFAULT_TEAM, DEFAULT_THRESHOLDS, seedAlerts, seedDevices } from "./seed";
import { generateHistory, HISTORY_MS, LIVE_MS, sample } from "./sim";
import type { Alert, AutomationRules, Device, Hall, Health, Lang, Point, TeamMember, Thresholds } from "./types";

export interface KoshaState {
  now: number;
  anchor: number;
  devices: Device[];
  order: string[];
  series: Record<string, Record<string, Point[]>>;
  alerts: Alert[];
  halls: Hall[];
  thresholds: Thresholds;
  automation: AutomationRules;
  lang: Lang;
  role: Role;
  dismissed: string[];
  selectedId: string | null;
  sheetOpen: boolean;
  team: TeamMember[];
}

export type Role = "admin" | "operator";

export const USERS: Record<Role, { name: string; first: string; email: string; initials: string; title: string }> = {
  operator: { name: "Akash Shahade", first: "Akash", email: "akash@onio.in", initials: "AS", title: "Owner" },
  admin: { name: "Akash Shahade", first: "Akash", email: "admin@onio.in", initials: "AS", title: "Developer · Admin" },
};

interface Persisted {
  order: string[];
  bays: Record<string, string | null>;
  halls: Hall[];
  thresholds: Thresholds;
  automation: AutomationRules;
  lang: Lang;
  role: Role;
  added: Device[];
  removed: string[];
  containers: Record<string, Device["container"]>;
  team: TeamMember[];
}

const KEY = "kosha:v1";
let state: KoshaState | null = null;
let removed: string[] = [];
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function load(): Partial<Persisted> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Persisted>;
  } catch {
    return {};
  }
}

function persist(s: KoshaState) {
  const seeded = new Set(seedDevices(s.anchor).map((d) => d.id));
  const data: Persisted = {
    order: s.order,
    bays: Object.fromEntries(s.devices.map((d) => [d.id, d.bay])),
    halls: s.halls,
    thresholds: s.thresholds,
    automation: s.automation,
    lang: s.lang,
    role: s.role,
    added: s.devices.filter((d) => !seeded.has(d.id)),
    removed,
    containers: Object.fromEntries(s.devices.map((d) => [d.id, d.container])),
    team: s.team,
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage full or disabled: the demo still works, it just won't remember changes.
  }
}

function init(): KoshaState {
  const anchor = Date.now();
  const saved = load();
  removed = saved.removed ?? [];
  const added = (saved.added ?? []).map((d) => ({ ...d, lastSeen: anchor }));
  const devices = [...seedDevices(anchor), ...added]
    .filter((d) => !removed.includes(d.id))
    .map((d) => ({
      ...d,
      bay: saved.bays && d.id in saved.bays ? saved.bays[d.id] : d.bay,
      container: saved.containers?.[d.id] ?? d.container,
    }));
  const series = Object.fromEntries(devices.map((d) => [d.id, generateHistory(d, anchor)]));
  const ids = devices.map((d) => d.id);
  const order = [...(saved.order ?? []).filter((id) => ids.includes(id)), ...ids.filter((id) => !saved.order?.includes(id))];
  const automation = saved.automation ?? DEFAULT_AUTOMATION;
  setCurrentLang(saved.lang ?? "en");

  return {
    now: anchor,
    anchor,
    devices: devices.map((d) => ({ ...d, actuators: runAutomation(d, latestReadings(d, series[d.id]), automation, anchor).actuators })),
    order,
    series,
    alerts: seedAlerts(anchor).filter((a) => ids.includes(a.deviceId)),
    halls: saved.halls ?? DEFAULT_HALLS,
    thresholds: saved.thresholds ?? DEFAULT_THRESHOLDS,
    automation,
    lang: saved.lang ?? "en",
    role: saved.role ?? "admin",
    dismissed: [],
    selectedId: null,
    sheetOpen: false,
    team: saved.team?.length ? saved.team : DEFAULT_TEAM,
  };
}

function set(fn: (s: KoshaState) => KoshaState, save = true) {
  if (!state) return;
  state = fn(state);
  if (save) persist(state);
  listeners.forEach((l) => l());
}

function tick() {
  set((s) => {
    const now = Date.now();
    const dt = (now - s.now) / 60000;
    const series = { ...s.series };
    const newAlerts: Alert[] = [];
    const devices = s.devices.map((d) => {
      const cur = { ...series[d.id] };
      for (const ch of d.channels) {
        const pts = cur[ch.id] ?? [];
        const next = [...pts, { t: now, v: sample(d, ch, now, s.anchor, Math.random) }];
        cur[ch.id] = next[0].t < now - HISTORY_MS ? next.slice(1) : next;
      }
      series[d.id] = cur;
      const accrued = d.actuators.map((a) => (a.on ? { ...a, runtimeToday: a.runtimeToday + dt } : a));
      const moved = { ...d, actuators: accrued, lastSeen: now, network: { ...d.network, rssi: jitter(d.network.rssi) } };
      const { actuators, events } = runAutomation(moved, latestReadings(moved, cur), s.automation, now);
      events.forEach((e, i) =>
        newAlerts.push({ id: `ev-${now}-${d.id}-${i}`, deviceId: d.id, severity: "info", title: e.title, detail: e.detail, ts: now, state: "resolved", read: false }),
      );
      return { ...moved, actuators };
    });
    return { ...s, now, devices, series, alerts: newAlerts.length ? [...newAlerts, ...s.alerts] : s.alerts };
  }, false);
}

function jitter(rssi: number) {
  const n = rssi + Math.round((Math.random() - 0.5) * 2);
  return Math.min(-48, Math.max(-78, n));
}

function subscribe(l: () => void) {
  listeners.add(l);
  if (!timer) timer = setInterval(tick, LIVE_MS);
  return () => {
    listeners.delete(l);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

function getSnapshot() {
  if (!state) state = init();
  return state;
}

const getServerSnapshot = () => null;

/** Null during server render and hydration; the live store afterwards. */
export function useKosha() {
  return useSyncExternalStore<KoshaState | null>(subscribe, getSnapshot, getServerSnapshot);
}

export function useT() {
  const s = useKosha();
  const lang = s?.lang ?? "en";
  return (key: TKey | (string & {}), vars?: Vars | string) => translate(lang, key, vars);
}

/** Developer/admin sees firmware, network internals, rules and layout editing. */
export function useIsAdmin() {
  return (useKosha()?.role ?? "admin") === "admin";
}

const clock = {
  subscribe(l: () => void) {
    const id = setInterval(l, 1000);
    return () => clearInterval(id);
  },
  get: () => Math.floor(Date.now() / 1000) * 1000,
};

/** A 1 s clock for "updated 3s ago" labels without re-rendering the whole store. */
export function useNow() {
  return useSyncExternalStore(clock.subscribe, clock.get, () => 0);
}

export function healthOf(s: KoshaState, d: Device): Health {
  const h2s = d.channels.find((c) => c.kind === "h2s");
  return evaluate(d, latestReadings(d, s.series[d.id]), s.thresholds, s.now, h2s ? baseline(s.series[d.id]?.[h2s.id], s.now) : undefined);
}

export function bayLabel(halls: Hall[], bay: string | null) {
  if (!bay) return "Unassigned";
  const [hallId, rc] = bay.split(":");
  const hall = halls.find((h) => h.id === hallId);
  const [r, c] = rc.split("-").map(Number);
  if (!hall || r >= hall.rows || c >= hall.cols) return "Unassigned";
  return `${hall.name} · ${String.fromCharCode(65 + r)}${c + 1}`;
}

export function validBay(halls: Hall[], bay: string | null) {
  return bayLabel(halls, bay) !== "Unassigned";
}

const patchDevice = (id: string, fn: (d: Device) => Device) =>
  set((s) => ({ ...s, devices: s.devices.map((d) => (d.id === id ? fn(d) : d)) }));

export const actions = {
  select: (id: string | null) => set((s) => (id ? { ...s, selectedId: id, sheetOpen: true } : { ...s, sheetOpen: false }), false),
  setLang: (lang: Lang) => {
    setCurrentLang(lang);
    set((s) => ({ ...s, lang }));
  },
  setRole: (role: Role) => set((s) => ({ ...s, role })),
  dismiss: (key: string) => set((s) => ({ ...s, dismissed: [...s.dismissed, key] }), false),
  setOrder: (order: string[]) => set((s) => ({ ...s, order })),

  moveToBay(id: string, bay: string | null) {
    set((s) => {
      const from = s.devices.find((d) => d.id === id)?.bay ?? null;
      return {
        ...s,
        devices: s.devices.map((d) => {
          if (d.id === id) return { ...d, bay };
          if (bay && d.bay === bay) return { ...d, bay: from };
          return d;
        }),
      };
    });
  },

  setActuator(id: string, actId: string, on: boolean) {
    patchDevice(id, (d) => ({
      ...d,
      actuators: d.actuators.map((a) =>
        a.id === actId ? { ...a, on, mode: "manual", reason: "Manual override", since: Date.now(), until: undefined } : a,
      ),
    }));
  },

  setAuto(id: string, actId: string) {
    set((s) => ({
      ...s,
      devices: s.devices.map((d) => {
        if (d.id !== id) return d;
        const reset = { ...d, actuators: d.actuators.map((a) => (a.id === actId ? { ...a, mode: "auto" as const, since: 0 } : a)) };
        const next = runAutomation(reset, latestReadings(reset, s.series[d.id]), s.automation, s.now).actuators;
        return { ...reset, actuators: next.map((a) => (a.since === 0 ? { ...a, since: s.now } : a)) };
      }),
    }));
  },

  ackAlert: (id: string) =>
    set((s) => ({ ...s, alerts: s.alerts.map((a) => (a.id === id ? { ...a, state: "acknowledged", read: true } : a)) })),
  resolveAlert: (id: string) =>
    set((s) => ({ ...s, alerts: s.alerts.map((a) => (a.id === id ? { ...a, state: "resolved", read: true } : a)) })),
  markAllRead: () => set((s) => ({ ...s, alerts: s.alerts.map((a) => ({ ...a, read: true })) })),

  addDevice(d: Device) {
    set((s) => ({
      ...s,
      devices: [...s.devices, d],
      order: [...s.order, d.id],
      series: { ...s.series, [d.id]: generateHistory(d, s.now) },
    }));
  },

  removeDevice(id: string) {
    removed = [...removed, id];
    set((s) => ({
      ...s,
      devices: s.devices.filter((d) => d.id !== id),
      order: s.order.filter((x) => x !== id),
      alerts: s.alerts.filter((a) => a.deviceId !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
      sheetOpen: s.selectedId === id ? false : s.sheetOpen,
    }));
  },

  updateContainer: (id: string, container: Device["container"]) => patchDevice(id, (d) => ({ ...d, container })),

  setHalls(halls: Hall[]) {
    set((s) => ({ ...s, halls, devices: s.devices.map((d) => (validBay(halls, d.bay) ? d : { ...d, bay: null })) }));
  },

  setThresholds: (thresholds: Thresholds) => set((s) => ({ ...s, thresholds })),
  setAutomation: (automation: AutomationRules) => set((s) => ({ ...s, automation })),

  removeTeamMember(id: string) {
    set((s) => {
      const member = s.team.find((m) => m.id === id);
      if (!member || member.role === "Owner") return s;
      return { ...s, team: s.team.filter((m) => m.id !== id) };
    });
  },

  resetDemo() {
    try {
      localStorage.removeItem(KEY);
    } catch {}
    removed = [];
    state = init();
    listeners.forEach((l) => l());
  },
};

export function t(s: KoshaState | null, key: TKey) {
  return translate(s?.lang ?? "en", key);
}

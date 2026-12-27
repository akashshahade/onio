import type { Actuator, Alert, AutomationRules, Device, Hall, TeamMember, Thresholds } from "./types";

const MIN = 60 * 1000;
const H = 60 * MIN;
const D = 24 * H;

export const WAREHOUSE = {
  name: "Amanora Warehouse",
  location: "Amanora Park Town, Hadapsar, Pune",
  storage: "Ambient, naturally ventilated",
};

export const DEFAULT_THRESHOLDS: Thresholds = {
  tempHigh: 32,
  tempCritical: 35,
  tempLow: 15,
  rhHigh: 75,
  rhCritical: 80,
  rhLow: 60,
  h2sWatch: 1.0,
  h2sCritical: 3.0,
  coreDeltaWatch: 3,
  coreDeltaCritical: 5,
};

export const DEFAULT_AUTOMATION: AutomationRules = {
  fan: { rhOn: 72, rhOff: 68, h2sOn: 0.8, deltaOn: 2.5 },
  cooling: { tempOn: 31, tempOff: 29, rhMax: 65 },
  uvc: { h2sOn: 1.0, cycleMin: 20, maxCycles: 4 },
};

export const DEFAULT_HALLS: Hall[] = [{ id: "h1", name: "Main hall", rows: 2, cols: 4 }];

export const DEFAULT_TEAM: TeamMember[] = [
  { id: "tm-owner", initials: "AS", name: "Akash Shahade", contact: "akash@onio.in", role: "Owner" },
  { id: "tm-supervisor", initials: "SJ", name: "Sunita Jadhav", contact: "sunita@onio.in", role: "Supervisor" },
  { id: "tm-field", initials: "AS", name: "Amol Shinde", contact: "+91 97654 •••21", role: "Field staff" },
];

export const STANDARD_CHANNELS: Device["channels"] = [
  { id: "t-core", kind: "temperature", probe: "core" },
  { id: "rh-core", kind: "humidity", probe: "core" },
  { id: "t-top", kind: "temperature", probe: "top" },
  { id: "rh-top", kind: "humidity", probe: "top" },
  { id: "h2s", kind: "h2s", probe: "air" },
];

export function standardActuators(anchor: number): Actuator[] {
  return [
    { id: "fan", kind: "fan", relay: 1, on: false, mode: "auto", reason: "Standby", since: anchor - 5 * H, runtimeToday: 0 },
    { id: "cooling", kind: "cooling", relay: 2, on: false, mode: "auto", reason: "Standby", since: anchor - 20 * H, runtimeToday: 0 },
    { id: "uvc", kind: "uvc", relay: 3, on: false, mode: "auto", reason: "Standby", since: anchor - 30 * H, runtimeToday: 0, cycles: 0 },
    { id: "aux", kind: "aux", relay: 4, on: false, mode: "manual", reason: "Not assigned", since: anchor - 30 * H, runtimeToday: 0 },
  ];
}

function sinceMidnight(anchor: number) {
  const d = new Date(anchor);
  d.setHours(0, 0, 0, 0);
  return anchor - d.getTime();
}

export function seedDevices(anchor: number): Device[] {
  const today = sinceMidnight(anchor) / MIN;
  const a2 = standardActuators(anchor).map((a): Actuator => {
    if (a.kind === "fan") return { ...a, on: true, since: anchor - 164 * MIN, runtimeToday: Math.min(164, today), reason: "H₂S above 0.8 ppm" };
    if (a.kind === "uvc")
      return { ...a, on: true, since: anchor - 8 * MIN, until: anchor + 12 * MIN, cycles: 3, runtimeToday: Math.min(48, today), reason: "Odour treatment" };
    return a;
  });
  return [
    {
      id: "KSH-1042",
      model: "Onio Node S1",
      firmware: "1.4.2",
      container: { name: "Container A1", variety: "Nashik red (Rabi)", loadKg: 2750, dims: { l: 5, w: 5, h: 6 }, loadedOn: anchor - 38 * D },
      channels: STANDARD_CHANNELS,
      actuators: standardActuators(anchor).map((a) => (a.kind === "fan" ? { ...a, runtimeToday: Math.min(42, today) } : a)),
      network: { type: "wifi", ssid: "Onio-WH1", rssi: -58, ip: "192.168.1.42", mac: "24:6F:28:A1:4C:10" },
      bay: "h1:0-0",
      lastSeen: anchor,
      bootedAt: anchor - 9 * D,
      profile: "steady",
      seed: 11,
    },
    {
      id: "KSH-1043",
      model: "Onio Node S1",
      firmware: "1.4.2",
      container: { name: "Container A2", variety: "Bhima Super", loadKg: 2700, dims: { l: 5, w: 5, h: 6 }, loadedOn: anchor - 36 * D },
      channels: STANDARD_CHANNELS,
      actuators: a2,
      network: { type: "wifi", ssid: "Onio-WH1", rssi: -67, ip: "192.168.1.43", mac: "24:6F:28:A1:4C:2E" },
      bay: "h1:0-1",
      lastSeen: anchor,
      bootedAt: anchor - 9 * D,
      profile: "odour",
      seed: 23,
    },
  ];
}

export function seedAlerts(anchor: number): Alert[] {
  return [
    {
      id: "al-5",
      deviceId: "KSH-1043",
      severity: "warning",
      title: "Odour rising in Container A2",
      detail: "H₂S crossed 1.0 ppm, about 4× the 24 h baseline. Fan and UV-C are running automatically. Check the top layer for soft or leaking bulbs.",
      ts: anchor - 134 * MIN,
      state: "open",
      read: false,
    },
    {
      id: "al-4",
      deviceId: "KSH-1043",
      severity: "info",
      title: "UV-C cycle started · Container A2",
      detail: "Automatic odour treatment, 20 min per cycle, up to 4 cycles a day.",
      ts: anchor - 133 * MIN,
      state: "resolved",
      read: false,
    },
    {
      id: "al-3",
      deviceId: "KSH-1043",
      severity: "info",
      title: "Fan started · Container A2",
      detail: "H₂S above 0.8 ppm. Ventilation switched on by relay 1.",
      ts: anchor - 164 * MIN,
      state: "resolved",
      read: true,
    },
    {
      id: "al-2",
      deviceId: "KSH-1042",
      severity: "warning",
      title: "High humidity in Container A1",
      detail: "Top probe reached 76% RH. Fan ran for 42 min and humidity returned to 67%.",
      ts: anchor - 26 * H,
      state: "resolved",
      read: true,
    },
    {
      id: "al-1",
      deviceId: "KSH-1042",
      severity: "info",
      title: "Firmware 1.4.2 installed",
      detail: "Both modules updated over the air. No action needed.",
      ts: anchor - 3 * D,
      state: "resolved",
      read: true,
    },
  ];
}

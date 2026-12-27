export type MetricKind = "temperature" | "humidity" | "h2s" | "co2" | "nh3";
export type ActuatorKind = "fan" | "cooling" | "uvc" | "aux";
export type Status = "healthy" | "watch" | "critical" | "offline";
export type Lang = "en" | "hi" | "mr";

/** One physical reading stream, e.g. the core probe's temperature. */
export interface Channel {
  id: string;
  kind: MetricKind;
  probe: "core" | "top" | "air";
}

export interface Actuator {
  id: string;
  kind: ActuatorKind;
  relay: number;
  on: boolean;
  mode: "auto" | "manual";
  reason: string;
  since: number;
  runtimeToday: number;
  /** UV-C only: current cycle end and cycles run today. */
  until?: number;
  cycles?: number;
}

export interface Container {
  name: string;
  variety: string;
  loadKg: number;
  dims: { l: number; w: number; h: number };
  loadedOn: number;
}

export interface Device {
  id: string;
  model: string;
  firmware: string;
  container: Container;
  channels: Channel[];
  actuators: Actuator[];
  network: { type: "wifi" | "lte"; ssid: string; rssi: number; ip: string; mac: string };
  bay: string | null;
  lastSeen: number;
  bootedAt: number;
  profile: "steady" | "odour";
  seed: number;
}

export interface Point {
  t: number;
  v: number;
}

export type Severity = "critical" | "warning" | "info";

export interface Alert {
  id: string;
  deviceId: string;
  severity: Severity;
  title: string;
  detail: string;
  ts: number;
  state: "open" | "acknowledged" | "resolved";
  read: boolean;
}

export interface Hall {
  id: string;
  name: string;
  rows: number;
  cols: number;
}

export interface Thresholds {
  tempHigh: number;
  tempCritical: number;
  tempLow: number;
  rhHigh: number;
  rhCritical: number;
  rhLow: number;
  h2sWatch: number;
  h2sCritical: number;
  coreDeltaWatch: number;
  coreDeltaCritical: number;
}

export interface AutomationRules {
  fan: { rhOn: number; rhOff: number; h2sOn: number; deltaOn: number };
  cooling: { tempOn: number; tempOff: number; rhMax: number };
  uvc: { h2sOn: number; cycleMin: number; maxCycles: number };
}

export interface Reason {
  code: "offline" | "h2s" | "delta" | "rh-high" | "rh-low" | "temp-high" | "temp-low";
  text: string;
  level: Exclude<Status, "healthy">;
}

export interface Health {
  status: Status;
  reasons: Reason[];
}

export type TeamRole = "Owner" | "Supervisor" | "Field staff";

export interface TeamMember {
  id: string;
  initials: string;
  name: string;
  contact: string;
  role: TeamRole;
}

import { pick, type Readings } from "./health";
import type { Actuator, AutomationRules, Device, Point } from "./types";

export interface AutomationEvent {
  title: string;
  detail: string;
}

function gasSpike(points: Point[] | undefined, current: number | undefined, samples: number, percent: number) {
  if (current === undefined || !points || points.length < samples) return false;
  const window = points.slice(-samples);
  const baseline = window.reduce((sum, p) => sum + p.v, 0) / window.length;
  return baseline > 0 && current > baseline * (1 + percent / 100);
}

/** Mirrors the relay logic the module runs on-device, so the UI can explain every switch. */
export function runAutomation(
  device: Device,
  r: Readings,
  rules: AutomationRules,
  now: number,
  h2sSeries?: Point[],
) {
  const h2s = pick(device, r, "h2s");
  const rh = Math.max(pick(device, r, "humidity", "core") ?? Number.NEGATIVE_INFINITY, pick(device, r, "humidity", "top") ?? Number.NEGATIVE_INFINITY);
  const temp = Math.max(pick(device, r, "temperature", "core") ?? Number.NEGATIVE_INFINITY, pick(device, r, "temperature", "top") ?? Number.NEGATIVE_INFINITY);
  const tempTrigger = Number.isFinite(temp) && temp > rules.fan.tempOn;
  const humidityTrigger = Number.isFinite(rh) && rh > rules.uvc.rhOn;
  const spike = gasSpike(h2sSeries, h2s, rules.uvc.baselineSamples, rules.uvc.gasSpikePercent);
  const events: AutomationEvent[] = [];
  const where = device.container.name;

  const actuators = device.actuators.map((a): Actuator => {
    if (a.mode === "manual") return a;
    let { on, reason } = a;

    if (a.kind === "fan" || a.kind === "cooling") {
      const next = tempTrigger;
      const nextReason = next ? `Temperature above ${rules.fan.tempOn} °C` : "Standby";
      if (next !== on) {
        events.push({
          title: `${a.kind === "fan" ? "Fan" : "Cooling pad"} ${next ? "started" : "stopped"} · ${where}`,
          detail: next ? nextReason : "Air is back within range.",
        });
      }
      on = next;
      reason = nextReason;
    }

    if (a.kind === "uvc") {
      const next = humidityTrigger || spike;
      const nextReason = spike ? `Gas ${rules.uvc.gasSpikePercent}% above baseline` : humidityTrigger ? `Humidity above ${rules.uvc.rhOn}%` : "Standby";
      if (next !== on) {
        events.push({
          title: `UV-C ${next ? "started" : "stopped"} · ${where}`,
          detail: next ? nextReason : "Air is back within range.",
        });
      }
      on = next;
      reason = nextReason;
    }

    if (a.kind === "aux") {
      on = false;
      reason = "Not assigned";
    }

    return { ...a, on, reason, until: undefined, since: on !== a.on ? now : a.since };
  });

  return { actuators, events };
}

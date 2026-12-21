import { coreDelta, pick, type Readings } from "./health";
import type { Actuator, AutomationRules, Device } from "./types";

const REST_MS = 40 * 60 * 1000;

export interface AutomationEvent {
  title: string;
  detail: string;
}

/** Mirrors the relay logic the module runs on-device, so the UI can explain every switch. */
export function runAutomation(device: Device, r: Readings, rules: AutomationRules, now: number) {
  const h2s = pick(device, r, "h2s");
  const rh = Math.max(pick(device, r, "humidity", "core") ?? 0, pick(device, r, "humidity", "top") ?? 0);
  const top = pick(device, r, "temperature", "top") ?? pick(device, r, "temperature", "core");
  const delta = coreDelta(device, r);
  const events: AutomationEvent[] = [];
  const where = device.container.name;

  const actuators = device.actuators.map((a): Actuator => {
    if (a.mode === "manual") return a;
    let { on, reason, until, cycles } = a;

    if (a.kind === "fan") {
      const trigger =
        h2s !== undefined && h2s >= rules.fan.h2sOn
          ? `H₂S above ${rules.fan.h2sOn} ppm`
          : rh >= rules.fan.rhOn
            ? `Humidity above ${rules.fan.rhOn}%`
            : delta !== undefined && delta >= rules.fan.deltaOn
              ? `Core ${delta.toFixed(1)} °C above top`
              : null;
      const clear = (h2s ?? 0) < rules.fan.h2sOn * 0.75 && rh < rules.fan.rhOff && (delta ?? 0) < rules.fan.deltaOn - 1;
      if (trigger) {
        on = true;
        reason = trigger;
      } else if (clear) {
        on = false;
        reason = "Standby";
      }
    }

    if (a.kind === "cooling" && top !== undefined) {
      if (top >= rules.cooling.tempOn && rh < rules.cooling.rhMax) {
        on = true;
        reason = `Top probe above ${rules.cooling.tempOn} °C`;
      } else if (top < rules.cooling.tempOff || rh >= rules.cooling.rhMax + 3) {
        on = false;
        reason = rh >= rules.cooling.rhMax && top >= rules.cooling.tempOn ? "Held off · too humid to cool" : "Standby";
      }
    }

    if (a.kind === "uvc") {
      const n = cycles ?? 0;
      if (on && until && now >= until) {
        on = false;
        until = undefined;
        reason = n >= rules.uvc.maxCycles ? "Daily limit reached" : "Resting between cycles";
        events.push({ title: `UV-C cycle ${n} complete · ${where}`, detail: `${rules.uvc.cycleMin} min treatment finished.` });
      } else if (!on && h2s !== undefined && h2s >= rules.uvc.h2sOn && n < rules.uvc.maxCycles && now - a.since >= REST_MS) {
        on = true;
        cycles = n + 1;
        until = now + rules.uvc.cycleMin * 60 * 1000;
        reason = "Odour treatment";
        events.push({ title: `UV-C cycle ${cycles} started · ${where}`, detail: `H₂S above ${rules.uvc.h2sOn} ppm.` });
      } else if (!on && (h2s === undefined || h2s < rules.uvc.h2sOn)) {
        reason = "Standby";
      }
    }

    if (a.kind === "fan" && on !== a.on) {
      events.push({ title: `Fan ${on ? "started" : "stopped"} · ${where}`, detail: on ? reason : "Air is back within range." });
    }

    return { ...a, on, reason, until, cycles, since: on !== a.on ? now : a.since };
  });

  return { actuators, events };
}

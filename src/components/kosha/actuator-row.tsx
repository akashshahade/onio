"use client";

import { ACTUATORS } from "@/lib/catalog";
import { actions, useNow, useT } from "@/lib/store";
import type { Actuator } from "@/lib/types";
import { Switch } from "@/components/ui/switch";
import { cn, formatDuration, formatTime } from "@/lib/utils";

export function ActuatorRow({ deviceId, a, maxCycles, compact }: { deviceId: string; a: Actuator; maxCycles: number; compact?: boolean }) {
  const t = useT();
  const now = useNow();
  const meta = ACTUATORS[a.kind];
  const left = a.until && now ? Math.max(0, Math.ceil((a.until - now) / 60000)) : undefined;

  let detail = t(a.mode === "manual" ? "Manual override" : a.reason);
  if (a.kind === "uvc" && a.on && left !== undefined) detail = t("Cycle {n} of {max} · {left} min left", { n: a.cycles ?? 0, max: maxCycles, left });
  else if (a.kind === "uvc" && a.mode === "auto" && !a.on && a.cycles)
    detail = t("{reason} · {n} of {max} cycles today", { reason: t(a.reason), n: a.cycles, max: maxCycles });

  return (
    <div className={cn("flex flex-wrap items-center gap-3.5", compact ? "py-3" : "px-5 py-4")}>
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors",
          a.on ? "bg-primary-soft text-primary-strong" : "bg-muted text-muted-foreground",
        )}
      >
        <meta.icon className={cn("size-[18px]", a.on && a.kind === "fan" && "animate-[spin_2.4s_linear_infinite]")} strokeWidth={1.8} />
      </span>
      <div className="min-w-[120px] flex-1">
        <p className="flex items-center gap-2 text-[13.5px] font-medium text-ink">
          {t(meta.label)}
          <span className={cn("text-[11.5px] font-medium", a.on ? "text-primary-strong" : "text-subtle")}>{a.on ? t("act.on") : t("act.off")}</span>
        </p>
        <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
          {detail}
          {a.on && ` · ${t("since {time}", { time: formatTime(a.since) })}`}
        </p>
        {!compact && (
          <p className="mt-0.5 text-[11.5px] text-subtle tabular">
            {t("Relay {n} · {duration} today", { n: a.relay, duration: formatDuration(a.runtimeToday) })}
          </p>
        )}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-3">
        <div
          className="flex h-7 rounded-lg bg-muted p-0.5 text-[11.5px] font-medium"
          role="group"
          aria-label={t("{name} mode", { name: t(meta.label) })}
        >
          {(["auto", "manual"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={a.mode === m}
              onClick={() => (m === "auto" ? actions.setAuto(deviceId, a.id) : actions.setActuator(deviceId, a.id, a.on))}
              className={cn(
                "rounded-md px-2.5 transition-colors",
                a.mode === m ? "bg-background text-ink shadow-sm" : "text-muted-foreground hover:text-ink",
              )}
            >
              {t(`act.${m}`)}
            </button>
          ))}
        </div>
        <Switch
          checked={a.on}
          onCheckedChange={(v) => actions.setActuator(deviceId, a.id, v)}
          aria-label={t(a.on ? "{name} on" : "{name} off", { name: t(meta.label) })}
        />
      </div>
    </div>
  );
}

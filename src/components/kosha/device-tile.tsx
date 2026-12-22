"use client";

import { CircleCheck, GripVertical, Wifi } from "lucide-react";

import { Sparkline } from "@/components/kosha/sparkline";
import { STATUS_TONE, StatusPill } from "@/components/kosha/status";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ACTUATORS, HARDWARE, METRICS, PROBES, fmt, sensorColumns } from "@/lib/catalog";
import { baseline, latestReadings } from "@/lib/health";
import { downsample } from "@/lib/sim";
import { actions, bayLabel, healthOf, useNow, useT, type KoshaState } from "@/lib/store";
import type { Device } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";

const DAY = 24 * 3600e3;

export function DeviceTile({
  s,
  device,
  editing,
  dragging,
  handleProps,
}: {
  s: KoshaState;
  device: Device;
  editing?: boolean;
  dragging?: boolean;
  handleProps?: React.HTMLAttributes<HTMLElement>;
}) {
  const t = useT();
  const now = useNow();
  const health = healthOf(s, device);
  const r = latestReadings(device, s.series[device.id]);
  const tone = STATUS_TONE[health.status];

  const trendCh = device.channels.find((c) => c.kind === "h2s") ?? device.channels[0];
  const trendAll = s.series[device.id]?.[trendCh.id] ?? [];
  const h2sBase = trendCh.kind === "h2s" ? baseline(trendAll, s.now) : undefined;
  const trend = downsample(trendAll.filter((p) => p.t >= s.now - DAY), 96);
  const trendMax = Math.max(...trend.map((p) => p.v), 0);
  const showThreshold = trendCh.kind === "h2s" && trendMax > s.thresholds.h2sWatch * 0.5;
  const open = () => !editing && actions.select(device.id);

  return (
    <article
      role={editing ? undefined : "button"}
      tabIndex={editing ? undefined : 0}
      aria-label={
        editing ? undefined : t("{name}, {status}. Open details", { name: t(device.container.name), status: t(`status.${health.status}`) })
      }
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      }}
      className={cn(
        "group relative flex h-full flex-col rounded-2xl border bg-card p-5 shadow-xs outline-none transition-[border-color,box-shadow,transform] duration-200",
        !editing && "cursor-pointer hover:border-[#d4d4d4] hover:shadow-[0_8px_24px_-12px_rgba(23,23,23,0.16)] focus-visible:ring-[3px] focus-visible:ring-ring/25",
        health.status === "watch" && "border-warning/25",
        health.status === "critical" && "border-destructive/30",
        health.status === "offline" && "opacity-75",
        editing && "border-dashed",
        dragging && "z-10 scale-[1.015] shadow-lg",
      )}
    >
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-ink">{t(device.container.name)}</h3>
          <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
            {t(bayLabel(s.halls, device.bay))} · {t(device.container.variety)}
          </p>
        </div>
        {editing ? (
          <button
            type="button"
            aria-label={t("Drag {name}", { name: t(device.container.name) })}
            className="-mr-1.5 -mt-1 flex size-8 cursor-grab touch-none items-center justify-center rounded-lg text-subtle hover:bg-muted hover:text-ink active:cursor-grabbing"
            {...handleProps}
          >
            <GripVertical className="size-4" />
          </button>
        ) : (
          <StatusPill status={health.status} />
        )}
      </header>

      <p className={cn("mt-3 flex min-h-5 items-center gap-1.5 text-[12.5px]", health.reasons.length ? tone.text : "text-muted-foreground")}>
        {health.reasons.length ? (
          <>
            <tone.icon className="size-3.5 shrink-0" strokeWidth={2} />
            <span className="truncate">{t(health.reasons[0].text)}</span>
          </>
        ) : (
          <>
            <CircleCheck className="size-3.5 shrink-0 text-success" strokeWidth={2} />
            {t("All readings within range")}
          </>
        )}
      </p>

      <dl className="mt-4 grid grid-cols-3 gap-x-3 gap-y-4">
        {sensorColumns(device.channels).map(({ key, probe, main, sub }) => {
          const meta = METRICS[main.kind];
          const label = probe === "air" ? t(`metric.${main.kind}`, meta.short) : t(`sensor.${probe}`, `${PROBES[probe]} sensor`);
          return (
            <div key={key} className="min-w-0">
              <dt className="flex items-center gap-1 text-[11.5px] text-muted-foreground">
                <meta.icon className="size-3.5 shrink-0 text-subtle" strokeWidth={1.8} />
                <span className="truncate">{label}</span>
              </dt>
              <dd className="mt-1">
                <span className="text-[22px] font-semibold leading-none tracking-[-0.03em] text-ink tabular">{fmt(main.kind, r[main.id])}</span>
                <span className="ml-0.5 text-[12px] font-medium text-muted-foreground">{meta.unit}</span>
              </dd>
              <dd className="mt-1 truncate text-[11.5px] text-subtle tabular">
                {sub
                  ? t("{v}% RH", { v: fmt(sub.kind, r[sub.id]) })
                  : main.kind === "h2s" && h2sBase !== undefined
                    ? t("Baseline {v}", { v: fmt("h2s", h2sBase) })
                    : HARDWARE[main.kind]}
              </dd>
            </div>
          );
        })}
      </dl>

      <div className="mt-4">
        <div className="mb-1 flex items-center justify-between text-[11px] text-subtle">
          <span>{t("{metric} · 24 h", { metric: t(METRICS[trendCh.kind].short) })}</span>
          {showThreshold && <span className="text-warning">{t("Watch {n} ppm", { n: s.thresholds.h2sWatch })}</span>}
        </div>
        <Sparkline
          points={trend}
          color={health.status === "healthy" ? "#24B47E" : tone.hex}
          height={38}
          threshold={showThreshold ? s.thresholds.h2sWatch : undefined}
        />
      </div>

      <footer className="mt-4 flex flex-wrap items-center gap-1.5 border-t pt-3.5">
        {device.actuators.map((a) => {
          const meta = ACTUATORS[a.kind];
          return (
            <Tooltip key={a.id}>
              <TooltipTrigger asChild>
                <span
                  className={cn(
                    "inline-flex h-6 items-center gap-1 rounded-full px-2 text-[11.5px] font-medium",
                    a.on ? "bg-primary-soft text-primary-strong" : "bg-muted/70 text-muted-foreground",
                  )}
                >
                  <meta.icon className="size-3" strokeWidth={2} />
                  {t(`act.${a.kind}`)}
                </span>
              </TooltipTrigger>
              <TooltipContent>
                {t(meta.label)} · {a.on ? t("act.on") : t("act.off")} · {a.mode === "auto" ? t(a.reason) : t("act.manual")}
              </TooltipContent>
            </Tooltip>
          );
        })}
        <span className="ml-auto flex items-center gap-1 text-[11.5px] text-subtle tabular">
          <Wifi className="size-3" strokeWidth={2} />
          {now ? timeAgo(device.lastSeen, Math.max(now, device.lastSeen)) : ""}
        </span>
      </footer>
    </article>
  );
}

"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, CircleCheck, Lightbulb, Minus } from "lucide-react";

import { ActuatorRow } from "@/components/kosha/actuator-row";
import { ExportDataPanel } from "@/components/kosha/export-data-panel";
import { ReadingChart, type Range } from "@/components/kosha/reading-chart";
import { SignalBars } from "@/components/kosha/signal-bars";
import { SEVERITY_TONE, STATUS_TONE, StatusPill } from "@/components/kosha/status";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ADVICE, HARDWARE, METRICS, PROBES, capacityKg, fmt, metricGroups, signalQuality } from "@/lib/catalog";
import { latestReadings } from "@/lib/health";
import { actions, bayLabel, healthOf, useKosha, useNow, useT, type KoshaState } from "@/lib/store";
import type { Device, Point } from "@/lib/types";
import { cn, formatDate, timeAgo } from "@/lib/utils";

export function DeviceSheet() {
  const s = useKosha();
  const t = useT();
  const device = s?.devices.find((d) => d.id === s.selectedId);
  return (
    <Sheet open={!!s?.sheetOpen && !!device} onOpenChange={(o) => !o && actions.select(null)}>
      <SheetContent className="w-full gap-0 bg-canvas p-0 sm:max-w-[760px]">
        {s && device ? (
          <DeviceDetail key={device.id} s={s} device={device} />
        ) : (
          <SheetTitle className="sr-only">{t("Container details")}</SheetTitle>
        )}
      </SheetContent>
    </Sheet>
  );
}

function valueAt(points: Point[] | undefined, t: number) {
  if (!points?.length) return undefined;
  for (let i = points.length - 1; i >= 0; i--) if (points[i].t <= t) return points[i].v;
  return undefined;
}

function DeviceDetail({ s, device }: { s: KoshaState; device: Device }) {
  const t = useT();
  const now = useNow();
  const [range, setRange] = useState<Range>("24h");
  const health = healthOf(s, device);
  const tone = STATUS_TONE[health.status];
  const series = s.series[device.id] ?? {};
  const r = latestReadings(device, series);
  const days = Math.max(1, Math.round((s.now - device.container.loadedOn) / 86400e3));
  const alerts = s.alerts.filter((a) => a.deviceId === device.id).slice(0, 6);
  const sig = signalQuality(device.network.rssi);
  const uptimeH = Math.round((s.now - device.bootedAt) / 3600e3);
  const advice = [...new Set(health.reasons.map((x) => x.code))].map((c) => ADVICE[c]).filter(Boolean);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b bg-background px-6 pb-5 pt-6">
        <div className="flex items-center gap-3 pr-8">
          <SheetTitle className="text-[19px] font-semibold tracking-[-0.025em] text-ink">{t(device.container.name)}</SheetTitle>
          <StatusPill status={health.status} />
        </div>
        <SheetDescription className="mt-1 text-[13px] text-muted-foreground">
          {t(bayLabel(s.halls, device.bay))} · {t(device.container.variety)} · {t("{n} t", { n: (device.container.loadKg / 1000).toFixed(2) })} ·{" "}
          {t("day {n} in storage", { n: days })}
        </SheetDescription>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
        {health.reasons.length ? (
          <div className={cn("rounded-2xl border p-4", tone.border, tone.bg)}>
            <p className={cn("flex items-center gap-2 text-[13.5px] font-semibold", tone.text)}>
              <tone.icon className="size-4" strokeWidth={2} />
              {t(health.status === "critical" ? "Act now" : health.status === "offline" ? "Module offline" : "Needs attention")}
            </p>
            <ul className="mt-2 space-y-1 text-[13px] text-ink">
              {health.reasons.map((x) => (
                <li key={x.text} className="flex gap-2">
                  <span className={cn("mt-[7px] size-1 shrink-0 rounded-full", tone.dot)} />
                  {t(x.text)}
                </li>
              ))}
            </ul>
            {advice.length > 0 && (
              <div className="mt-3 border-t border-black/5 pt-3">
                <p className="flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground">
                  <Lightbulb className="size-3.5" /> {t("Recommended")}
                </p>
                <ul className="mt-1 space-y-1 text-[13px] leading-relaxed text-[#404040]">
                  {advice.map((a) => (
                    <li key={a}>{t(a)}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-2xl border border-success/20 bg-success-soft/70 p-4">
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" strokeWidth={2} />
            <div>
              <p className="text-[13.5px] font-semibold text-ink">{t("Stored well")}</p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {t("Temperature, humidity and odour are inside the ideal range for ambient onion storage.")}
              </p>
            </div>
          </div>
        )}

        <section aria-label={t("Live readings")} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {metricGroups(device.channels).flatMap(({ kind, channels }) =>
            channels.map((c) => {
              const v = r[c.id];
              const prev = valueAt(series[c.id], s.now - 3600e3);
              const d = v !== undefined && prev !== undefined ? v - prev : 0;
              const flat = Math.abs(d) < (kind === "h2s" ? 0.02 : kind === "humidity" ? 0.5 : 0.1);
              const Trend = flat ? Minus : d > 0 ? ArrowUpRight : ArrowDownRight;
              const meta = METRICS[kind];
              return (
                <div key={c.id} className="rounded-xl border bg-background p-3.5">
                  <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                    <meta.icon className="size-3.5 text-subtle" strokeWidth={1.8} />
                    {kind === "h2s" ? t("metric.h2s") : t(`${PROBES[c.probe]} ${kind === "temperature" ? "temp" : meta.short}`)}
                  </p>
                  <p className="mt-1.5">
                    <span className="text-[24px] font-semibold tracking-[-0.03em] text-ink tabular">{fmt(kind, v)}</span>
                    <span className="ml-0.5 text-[12px] text-muted-foreground">{meta.unit}</span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-subtle tabular">
                    <Trend className="size-3" />
                    {flat ? t("Steady") : `${d > 0 ? "+" : ""}${fmt(kind, d)}`} · {t("1 h")}
                  </p>
                </div>
              );
            }),
          )}
        </section>

        <section className="rounded-2xl border bg-background">
          <div className="flex items-center justify-between gap-3 border-b px-5 py-3">
            <h3 className="text-[14px] font-semibold text-ink">{t("History")}</h3>
            <Tabs value={range} onValueChange={(v) => setRange(v as Range)}>
              <TabsList className="h-8">
                <TabsTrigger value="1h">{t("1 H")}</TabsTrigger>
                <TabsTrigger value="24h">{t("24 H")}</TabsTrigger>
                <TabsTrigger value="7d">{t("7 D")}</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="divide-y">
            {metricGroups(device.channels).map(({ kind, channels }) => {
              const meta = METRICS[kind];
              return (
                <div key={kind} className="px-3 pb-3 pt-4 sm:px-5">
                  <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-2 sm:px-0">
                    <p className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
                      <meta.icon className="size-3.5 text-subtle" strokeWidth={1.8} />
                      {t(meta.label)}
                    </p>
                    {channels.length > 1 &&
                      channels.map((c, i) => (
                        <span key={c.id} className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                          <span className="h-0.5 w-3 rounded-full" style={{ background: meta.colors[i] }} />
                          {t(PROBES[c.probe])}
                        </span>
                      ))}
                    {(kind === "temperature" || kind === "humidity") && (
                      <span className="ml-auto flex items-center gap-1.5 text-[11.5px] text-subtle">
                        <span className="size-2.5 rounded-sm bg-primary/10" />
                        {t(kind === "temperature" ? "Ideal 25–30 °C" : "Ideal 65–70%")}
                      </span>
                    )}
                  </div>
                  <ReadingChart device={device} kind={kind} series={series} range={range} now={s.now} thresholds={s.thresholds} />
                </div>
              );
            })}
          </div>
        </section>

        <ExportDataPanel device={device} series={series} now={s.now} />

        <section className="rounded-2xl border bg-background">
          <div className="border-b px-5 py-3">
            <h3 className="text-[14px] font-semibold text-ink">{t("Equipment")}</h3>
            <p className="text-[12.5px] text-muted-foreground">{t("Relays switch automatically. Use a switch to override.")}</p>
          </div>
          <div className="divide-y">
            {device.actuators.map((a) => (
              <ActuatorRow key={a.id} deviceId={device.id} a={a} maxCycles={s.automation.uvc.maxCycles} />
            ))}
          </div>
        </section>

        <div className="grid gap-5 md:grid-cols-2">
          <section className="rounded-2xl border bg-background">
            <h3 className="border-b px-5 py-3 text-[14px] font-semibold text-ink">{t("Container")}</h3>
            <dl className="divide-y text-[13px]">
              <Row k={t("Variety")} v={t(device.container.variety)} />
              <Row
                k={t("Load")}
                v={t("{load} t of ~{capacity} t", {
                  load: (device.container.loadKg / 1000).toFixed(2),
                  capacity: (capacityKg(device.container.dims) / 1000).toFixed(2),
                })}
              />
              <Row k={t("Size")} v={t("{l} × {w} × {h} ft", { l: device.container.dims.l, w: device.container.dims.w, h: device.container.dims.h })} />
              <Row
                k={t("Stored since")}
                v={t(days === 1 ? "{date} · {n} day" : "{date} · {n} days", { date: formatDate(device.container.loadedOn), n: days })}
              />
              <Row k={t("Position")} v={t(bayLabel(s.halls, device.bay))} />
            </dl>
          </section>
          <section className="rounded-2xl border bg-background">
            <h3 className="border-b px-5 py-3 text-[14px] font-semibold text-ink">{t("Module")}</h3>
            <dl className="divide-y text-[13px]">
              <Row k={t("Module ID")} v={<span className="font-mono text-[12px]">{device.id}</span>} />
              <Row k={t("Model")} v={s.role === "admin" ? `${t(device.model)} · fw ${device.firmware}` : t(device.model)} />
              <Row
                k={t("Sensors")}
                v={metricGroups(device.channels)
                  .filter((g) => g.kind !== "humidity")
                  .map((g) => `${g.channels.length > 1 ? `${g.channels.length} × ` : ""}${HARDWARE[g.kind]}`)
                  .join(", ")}
              />
              <Row
                k={t("Signal")}
                v={
                  <span className="flex items-center justify-end gap-2">
                    <SignalBars rssi={device.network.rssi} />
                    <span className="tabular">
                      {t(sig.label)} · {device.network.rssi} dBm
                    </span>
                  </span>
                }
              />
              {s.role === "admin" && <Row k={t("Network")} v={`${device.network.ssid} · ${device.network.ip}`} />}
              {s.role === "admin" && <Row k={t("Uptime")} v={t("{d} d {h} h", { d: Math.floor(uptimeH / 24), h: uptimeH % 24 })} />}
            </dl>
          </section>
        </div>

        <section className="rounded-2xl border bg-background">
          <h3 className="border-b px-5 py-3 text-[14px] font-semibold text-ink">{t("Recent events")}</h3>
          {alerts.length ? (
            <ol className="relative px-5 py-4">
              {alerts.map((a, i) => {
                const st = SEVERITY_TONE[a.severity];
                return (
                  <li key={a.id} className="relative flex gap-3 pb-4 last:pb-0">
                    {i < alerts.length - 1 && <span className="absolute left-[5px] top-4 h-full w-px bg-border" />}
                    <span className={cn("relative mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-background ring-1 ring-border", st.bg)}>
                      <span className={cn("absolute inset-[2px] rounded-full", a.severity === "info" ? "bg-subtle" : a.severity === "warning" ? "bg-warning" : "bg-destructive")} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-ink">{t(a.title)}</p>
                      <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">{t(a.detail)}</p>
                      <p className="mt-0.5 text-[11.5px] text-subtle">{timeAgo(a.ts, Math.max(now, s.now))}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="px-5 py-6 text-[13px] text-muted-foreground">{t("No events yet.")}</p>
          )}
        </section>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-2.5">
      <dt className="shrink-0 text-muted-foreground">{k}</dt>
      <dd className="min-w-0 truncate text-right text-ink">{v}</dd>
    </div>
  );
}

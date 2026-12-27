"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { METRICS, metricGroups } from "@/lib/catalog";
import {
  buildContainerCsv,
  countReadings,
  csvFilename,
  downloadCsv,
  fromDatetimeLocal,
  historyBounds,
  toDatetimeLocal,
} from "@/lib/export-csv";
import { useT } from "@/lib/store";
import type { Device, MetricKind, Point } from "@/lib/types";
import { cn, formatDateTime } from "@/lib/utils";

const PRESETS = [
  { id: "1h", ms: 3600e3, label: "Last hour" },
  { id: "24h", ms: 24 * 3600e3, label: "Last 24 hours" },
  { id: "7d", ms: 7 * 24 * 3600e3, label: "Last 7 days" },
  { id: "custom", ms: 0, label: "Custom range" },
] as const;

type PresetId = (typeof PRESETS)[number]["id"];

export function ExportDataPanel({
  device,
  series,
  now,
}: {
  device: Device;
  series: Record<string, Point[]>;
  now: number;
}) {
  const t = useT();
  const bounds = useMemo(() => historyBounds(series, now), [series, now]);
  const groups = metricGroups(device.channels);
  const [preset, setPreset] = useState<PresetId>("24h");
  const [from, setFrom] = useState(() => toDatetimeLocal(Math.max(bounds.min, now - 24 * 3600e3)));
  const [to, setTo] = useState(() => toDatetimeLocal(now));
  const [kinds, setKinds] = useState<MetricKind[]>(() => groups.map((g) => g.kind));

  const fromTs = fromDatetimeLocal(from);
  const toTs = fromDatetimeLocal(to);
  const selected = device.channels.filter((c) => kinds.includes(c.kind));
  const rangeError =
    !Number.isFinite(fromTs) || !Number.isFinite(toTs)
      ? t("Choose a start and end time.")
      : fromTs >= toTs
        ? t("The start time must be before the end time.")
        : fromTs < bounds.min - 60_000
          ? t("Readings are only kept for the last 7 days.")
          : toTs > now + 60_000
            ? t("The end time cannot be in the future.")
            : selected.length === 0
              ? t("Select at least one reading to export.")
              : null;
  const rows = rangeError ? 0 : countReadings(series, selected.map((c) => c.id), fromTs, toTs);

  function applyPreset(id: PresetId) {
    setPreset(id);
    if (id === "custom") return;
    const ms = PRESETS.find((p) => p.id === id)?.ms ?? 24 * 3600e3;
    setFrom(toDatetimeLocal(Math.max(bounds.min, now - ms)));
    setTo(toDatetimeLocal(now));
  }

  function toggleKind(kind: MetricKind, on: boolean) {
    setKinds((prev) => (on ? [...new Set([...prev, kind])] : prev.filter((k) => k !== kind)));
  }

  function download() {
    if (rangeError) return toast.error(rangeError);
    if (!rows) return toast.error(t("No readings in this date range."));
    const { csv, rows: n } = buildContainerCsv({
      device,
      series,
      channels: selected,
      from: fromTs,
      to: toTs,
      containerName: device.container.name,
      variety: device.container.variety,
    });
    downloadCsv(csvFilename(device.container.name, fromTs, toTs), csv);
    toast.success(t("CSV downloaded"), { description: t("{n} readings from {from} to {to}.", { n, from: formatDateTime(fromTs), to: formatDateTime(toTs) }) });
  }

  return (
    <section className="rounded-2xl border bg-background">
      <div className="border-b px-5 py-3">
        <h3 className="text-[14px] font-semibold text-ink">{t("Download data")}</h3>
        <p className="text-[12.5px] text-muted-foreground">{t("Export this container's readings as a CSV file for Excel or reports.")}</p>
      </div>

      <div className="space-y-4 px-5 py-4">
        <div>
          <p className="mb-2 text-[12px] font-medium text-muted-foreground">{t("Date range")}</p>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={cn(
                  "rounded-lg border px-2.5 py-1.5 text-[12.5px] font-medium transition-colors",
                  preset === p.id ? "border-primary/40 bg-primary-soft/50 text-ink" : "border-input bg-background text-muted-foreground hover:bg-muted hover:text-ink",
                )}
              >
                {t(p.label)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="export-from">{t("From")}</Label>
            <Input
              id="export-from"
              type="datetime-local"
              value={from}
              min={toDatetimeLocal(bounds.min)}
              max={to}
              onChange={(e) => {
                setPreset("custom");
                setFrom(e.target.value);
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="export-to">{t("To")}</Label>
            <Input
              id="export-to"
              type="datetime-local"
              value={to}
              min={from}
              max={toDatetimeLocal(now)}
              onChange={(e) => {
                setPreset("custom");
                setTo(e.target.value);
              }}
            />
          </div>
        </div>

        <div>
          <p className="mb-2 text-[12px] font-medium text-muted-foreground">{t("Readings to include")}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {groups.map(({ kind }) => {
              const meta = METRICS[kind];
              const checked = kinds.includes(kind);
              return (
                <label key={kind} className="flex cursor-pointer items-center gap-2 text-[13px] text-ink">
                  <Checkbox checked={checked} onCheckedChange={(v) => toggleKind(kind, v === true)} aria-label={t(meta.label)} />
                  <meta.icon className="size-3.5 text-subtle" strokeWidth={1.8} />
                  {t(meta.label)}
                  <span className="text-[12px] text-muted-foreground">{meta.unit}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-xl bg-muted/50 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            {rangeError ? (
              <p className="text-[12.5px] text-destructive">{rangeError}</p>
            ) : (
              <>
                <p className="text-[13px] font-medium text-ink tabular">{t("{n} readings", { n: rows.toLocaleString("en-IN") })}</p>
                <p className="truncate text-[12px] text-muted-foreground">
                  {formatDateTime(fromTs)} – {formatDateTime(toTs)}
                </p>
              </>
            )}
          </div>
          <Button onClick={download} disabled={!!rangeError || rows === 0} className="shrink-0">
            <Download />
            {t("Download CSV")}
          </Button>
        </div>
      </div>
    </section>
  );
}

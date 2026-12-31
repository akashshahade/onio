"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CircleCheck, Map as MapIcon, Move, Plus } from "lucide-react";

import { AddDeviceDialog } from "@/components/kosha/add-device-dialog";
import { DeviceTile } from "@/components/kosha/device-tile";
import { SeverityIcon, STATUS_TONE } from "@/components/kosha/status";
import { PageContainer, PageHeader, PageSkeleton } from "@/components/shell/page";
import { Button } from "@/components/ui/button";
import { ACTUATORS } from "@/lib/catalog";
import { useAccount } from "@/components/auth/account-provider";
import { firstName, storagePhrase } from "@/lib/account";
import { latestReadings, pick } from "@/lib/health";
import { actions, healthOf, useKosha, useNow, useT, type KoshaState } from "@/lib/store";
import type { Device, Health, Status } from "@/lib/types";
import { cn, formatTime, timeAgo } from "@/lib/utils";

function greeting(now: number) {
  const h = new Date(now).getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function OverviewPage() {
  const s = useKosha();
  const t = useT();
  const { account } = useAccount();
  const [editing, setEditing] = useState(false);
  const [filter, setFilter] = useState<"all" | "attention">("all");
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  if (!s) return <PageSkeleton />;

  const devices = s.order.map((id) => s.devices.find((d) => d.id === id)).filter((d): d is Device => !!d);
  const health = new Map(devices.map((d) => [d.id, healthOf(s, d)]));
  const attention = devices.filter((d) => health.get(d.id)!.status !== "healthy");
  const shown = filter === "attention" && !editing ? attention : devices;

  function onDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id || !s) return;
    const from = s.order.indexOf(String(e.active.id));
    const to = s.order.indexOf(String(e.over.id));
    actions.setOrder(arrayMove(s.order, from, to));
  }

  return (
    <PageContainer>
      <PageHeader
        title={t("{greeting}, {name}", { greeting: t(greeting(s.now)), name: firstName(account.fullName) })}
        description={t(devices.length === 1 ? "{warehouse} · {n} container · {storage}" : "{warehouse} · {n} containers · {storage}", {
          warehouse: account.warehouse.name,
          n: devices.length,
          storage: t(storagePhrase(account.warehouse.storage)),
        })}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/warehouse">
                <MapIcon />
                {t("Warehouse map")}
              </Link>
            </Button>
            <AddDeviceDialog>
              <Button>
                <Plus />
                {t("common.addDevice")}
              </Button>
            </AddDeviceDialog>
          </>
        }
      />

      <Summary s={s} devices={devices} attention={attention} health={health} />

      <section className="mt-8" aria-labelledby="containers-h">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h2 id="containers-h" className="text-[16px] font-semibold tracking-[-0.02em] text-ink">
            {t("overview.containers")}
          </h2>
          <span className="text-[13px] text-subtle tabular">{devices.length}</span>
          <div className="ml-auto flex items-center gap-2">
            {!editing && (
              <div className="flex h-8 rounded-lg bg-muted p-[3px] text-[12.5px] font-medium" role="group" aria-label={t("Filter containers")}>
                {(
                  [
                    ["all", t("All")],
                    ["attention", t("Needs attention · {n}", { n: attention.length })],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={filter === k}
                    onClick={() => setFilter(k)}
                    className={cn("rounded-md px-2.5 transition-colors", filter === k ? "bg-background text-ink shadow-sm" : "text-muted-foreground hover:text-ink")}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            <Button variant={editing ? "ink" : "outline"} size="sm" onClick={() => setEditing((e) => !e)}>
              {editing ? <CircleCheck /> : <Move />}
              {editing ? t("overview.done") : t("overview.arrange")}
            </Button>
          </div>
        </div>

        {editing && (
          <p className="mb-4 rounded-xl border border-dashed bg-background px-4 py-2.5 text-[12.5px] text-muted-foreground">
            {t("Drag cards by the handle to reorder. Keyboard: focus a handle, press Space, use arrow keys, press Space again. Order saves automatically.")}
          </p>
        )}

        {shown.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border bg-card px-6 py-14 text-center">
            <CircleCheck className="size-6 text-success" strokeWidth={1.8} />
            <p className="mt-3 text-[14px] font-medium text-ink">{t("Nothing needs attention")}</p>
            <p className="mt-1 text-[13px] text-muted-foreground">{t("Every container is within its healthy range.")}</p>
          </div>
        ) : (
          <DndContext id="overview-dnd" sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={shown.map((d) => d.id)} strategy={rectSortingStrategy}>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {shown.map((d) => (
                  <SortableTile key={d.id} s={s} device={d} editing={editing} />
                ))}
                {!editing && filter === "all" && (
                  <AddDeviceDialog>
                    <button
                      type="button"
                      className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#d4d4d4] bg-transparent p-6 text-center transition-colors hover:border-primary/40 hover:bg-primary-soft/30"
                    >
                      <span className="flex size-10 items-center justify-center rounded-full bg-background shadow-xs ring-1 ring-border">
                        <Plus className="size-4 text-ink" />
                      </span>
                      <span className="mt-3 text-[13.5px] font-medium text-ink">{t("Add a module")}</span>
                      <span className="mt-1 max-w-[220px] text-[12.5px] leading-relaxed text-muted-foreground">
                        {t("One module per container. New sensors appear here automatically.")}
                      </span>
                    </button>
                  </AddDeviceDialog>
                )}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </section>

      <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Activity s={s} />
        <Equipment devices={devices} />
      </div>
    </PageContainer>
  );
}

function SortableTile({ s, device, editing }: { s: KoshaState; device: Device; editing: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: device.id, disabled: !editing });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn(isDragging && "relative z-10")}>
      <DeviceTile s={s} device={device} editing={editing} dragging={isDragging} handleProps={{ ...attributes, ...listeners }} />
    </div>
  );
}

function RangeMeter({ value, min, max, lo, hi }: { value: number | undefined; min: number; max: number; lo: number; hi: number }) {
  const pct = (v: number) => Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100));
  const ok = value !== undefined && value >= lo && value <= hi;
  return (
    <div className="relative mt-4 h-1 rounded-full bg-muted" aria-hidden>
      <div className="absolute inset-y-0 rounded-full bg-success/25" style={{ left: `${pct(lo)}%`, width: `${pct(hi) - pct(lo)}%` }} />
      {value !== undefined && (
        <span
          className={cn("absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card", ok ? "bg-success" : "bg-warning")}
          style={{ left: `${pct(value)}%` }}
        />
      )}
    </div>
  );
}

function Summary({ s, devices, attention, health }: { s: KoshaState; devices: Device[]; attention: Device[]; health: Map<string, Health> }) {
  const t = useT();
  const avg = (kind: "temperature" | "humidity") => {
    const vals = devices
      .filter((d) => health.get(d.id)!.status !== "offline")
      .flatMap((d) => {
        const r = latestReadings(d, s.series[d.id]);
        return [pick(d, r, kind, "core"), pick(d, r, kind, "top")].filter((v): v is number => v !== undefined);
      });
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : undefined;
  };
  const temp = avg("temperature");
  const rh = avg("humidity");
  const stock = devices.reduce((a, d) => a + d.container.loadKg, 0) / 1000;
  const open = s.alerts.filter((a) => a.state === "open");
  const critical = open.filter((a) => a.severity === "critical").length;

  const statuses = devices.map((d) => health.get(d.id)!.status);
  const overall: Status = statuses.includes("critical")
    ? "critical"
    : statuses.includes("watch")
      ? "watch"
      : statuses.length > 0 && statuses.every((x) => x === "offline")
        ? "offline"
        : "healthy";
  const healthy = statuses.filter((x) => x === "healthy").length;
  const headline =
    overall === "healthy"
      ? t("All containers healthy")
      : overall === "offline"
        ? t("All containers offline")
        : t(attention.length === 1 ? "{n} container needs attention" : "{n} containers need attention", { n: attention.length });

  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-xs" aria-label={t("Warehouse summary")}>
      <div className="flex items-center gap-2 border-b px-5 py-3 text-[13px]">
        <span className={cn("relative flex size-2 rounded-full", STATUS_TONE[overall].dot)}>
          {overall !== "healthy" && overall !== "offline" && (
            <span className={cn("absolute inset-0 rounded-full animate-[live-ping_2s_ease-out_infinite]", STATUS_TONE[overall].dot)} />
          )}
        </span>
        <span className="font-medium text-ink">{headline}</span>
        <span className="ml-auto text-muted-foreground tabular">
          {t("{n} of {total} healthy", { n: healthy, total: devices.length })}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-px bg-border lg:grid-cols-4">
        <Kpi
          label={t("kpi.stock")}
          value={stock.toFixed(2)}
          unit={t("t")}
          sub={t(devices.length === 1 ? "{n} container" : "{n} containers", { n: devices.length })}
        />
        <Kpi label={t("kpi.temp")} value={temp?.toFixed(1) ?? "—"} unit="°C" sub={t("Ideal 25–30 °C")}>
          <RangeMeter value={temp} min={15} max={40} lo={25} hi={30} />
        </Kpi>
        <Kpi label={t("kpi.rh")} value={rh?.toFixed(0) ?? "—"} unit="%" sub={t("Ideal 65–70%")}>
          <RangeMeter value={rh} min={40} max={90} lo={65} hi={70} />
        </Kpi>
        <Kpi
          label={t("kpi.alerts")}
          value={String(open.length)}
          sub={open.length ? t("{n} critical", { n: critical }) : t("All clear")}
          subClassName={critical ? "text-destructive" : open.length === 0 ? "text-success" : undefined}
        />
      </dl>
    </section>
  );
}

function Kpi({
  label,
  value,
  unit,
  sub,
  subClassName,
  children,
}: {
  label: string;
  value: string;
  unit?: string;
  sub: string;
  subClassName?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col bg-card p-5">
      <dt className="text-[12.5px] text-muted-foreground">{label}</dt>
      <dd className="mt-2 flex items-baseline gap-1">
        <span className="text-[28px] font-semibold leading-none tracking-[-0.035em] text-ink tabular">{value}</span>
        {unit && <span className="text-[13px] font-medium text-muted-foreground">{unit}</span>}
      </dd>
      <dd className="mt-auto">
        {children}
        <p className={cn("mt-2 text-[12px] text-subtle", subClassName)}>{sub}</p>
      </dd>
    </div>
  );
}

function Activity({ s }: { s: KoshaState }) {
  const t = useT();
  const now = useNow();
  const items = s.alerts.slice(0, 5);
  return (
    <section className="rounded-2xl border bg-card shadow-xs">
      <div className="flex items-center justify-between border-b px-5 py-3.5">
        <h2 className="text-[14px] font-semibold text-ink">{t("overview.activity")}</h2>
        <Link href="/alerts" className="text-[12.5px] font-medium text-primary-strong hover:underline">
          {t("common.viewAll")}
        </Link>
      </div>
      <ul className="divide-y">
        {items.map((a) => {
          const d = s.devices.find((x) => x.id === a.deviceId);
          return (
            <li key={a.id}>
              <button type="button" onClick={() => actions.select(a.deviceId)} className="flex w-full items-start gap-3 px-5 py-3 text-left transition-colors hover:bg-[#fafafa]">
                <SeverityIcon severity={a.severity} className="size-7" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-ink">{t(a.title)}</span>
                  <span className="block truncate text-[12px] text-muted-foreground">
                    {d && t(d.container.name)} · {t(a.state === "open" ? "Open" : a.state === "acknowledged" ? "Acknowledged" : "Resolved")}
                  </span>
                </span>
                <span className="shrink-0 text-[11.5px] text-subtle tabular">{timeAgo(a.ts, Math.max(now, s.now))}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Equipment({ devices }: { devices: Device[] }) {
  const t = useT();
  const all = devices.flatMap((d) => d.actuators.map((a) => ({ d, a })));
  const on = all.filter((x) => x.a.on);
  return (
    <section className="rounded-2xl border bg-card shadow-xs">
      <div className="flex items-center justify-between border-b px-5 py-3.5">
        <h2 className="text-[14px] font-semibold text-ink">{t("overview.equipment")}</h2>
        <span className="text-[12.5px] text-muted-foreground tabular">
          {t("{n} of {total} on", { n: on.length, total: all.length })}
        </span>
      </div>
      {on.length ? (
        <ul className="divide-y">
          {on.map(({ d, a }) => {
            const meta = ACTUATORS[a.kind];
            return (
              <li key={d.id + a.id}>
                <button type="button" onClick={() => actions.select(d.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-[#fafafa]">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-primary-soft text-primary-strong">
                    <meta.icon className={cn("size-3.5", a.kind === "fan" && "animate-[spin_2.4s_linear_infinite]")} strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-ink">
                      {t(meta.label)} · {t(d.container.name)}
                    </span>
                    <span className="block truncate text-[12px] text-muted-foreground">
                      {t(a.mode === "manual" ? "Manual override" : a.reason)}
                    </span>
                  </span>
                  <span className="shrink-0 text-[11.5px] text-subtle tabular">{t("since {time}", { time: formatTime(a.since) })}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">
          {t("Everything is on standby. Relays switch on automatically when needed.")}
        </p>
      )}
      <p className="border-t px-5 py-3 text-[12px] text-subtle">
        {t("{n} on standby", { n: all.length - on.length })} ·{" "}
        <Link href="/automation" className="font-medium text-primary-strong hover:underline">
          {t("Automation rules")}
        </Link>
      </p>
    </section>
  );
}

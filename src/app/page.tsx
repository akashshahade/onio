"use client";

import Link from "next/link";
import { useState } from "react";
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
import { BellRing, CircleCheck, Droplets, Map as MapIcon, Move, Package, Plus, Thermometer, type LucideIcon } from "lucide-react";

import { AddDeviceDialog } from "@/components/kosha/add-device-dialog";
import { DeviceTile } from "@/components/kosha/device-tile";
import { SeverityIcon, STATUS_TONE } from "@/components/kosha/status";
import { PageContainer, PageHeader, PageSkeleton } from "@/components/shell/page";
import { Button } from "@/components/ui/button";
import { ACTUATORS } from "@/lib/catalog";
import { latestReadings, pick } from "@/lib/health";
import { WAREHOUSE } from "@/lib/seed";
import { USERS, actions, healthOf, useKosha, useNow, useT, type KoshaState } from "@/lib/store";
import type { Device, Health, Status } from "@/lib/types";
import { cn, formatTime, timeAgo } from "@/lib/utils";

function greeting(now: number) {
  const h = new Date(now).getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function OverviewPage() {
  const s = useKosha();
  const t = useT();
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
        title={`${greeting(s.now)}, ${USERS[s.role].first}`}
        description={`${WAREHOUSE.name} · ${devices.length} ${devices.length === 1 ? "container" : "containers"} · ${WAREHOUSE.storage.toLowerCase()}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/warehouse">
                <MapIcon />
                Warehouse map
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
              <div className="flex h-8 rounded-lg bg-muted p-[3px] text-[12.5px] font-medium" role="group" aria-label="Filter containers">
                {(
                  [
                    ["all", "All"],
                    ["attention", `Needs attention · ${attention.length}`],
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
            Drag cards by the handle to reorder. Keyboard: focus a handle, press Space, use arrow keys, press Space again. Order saves automatically.
          </p>
        )}

        {shown.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border bg-card px-6 py-14 text-center">
            <CircleCheck className="size-6 text-success" strokeWidth={1.8} />
            <p className="mt-3 text-[14px] font-medium text-ink">Nothing needs attention</p>
            <p className="mt-1 text-[13px] text-muted-foreground">Every container is within its healthy range.</p>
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
                      <span className="mt-3 text-[13.5px] font-medium text-ink">Add a module</span>
                      <span className="mt-1 max-w-[220px] text-[12.5px] leading-relaxed text-muted-foreground">
                        One module per container. New sensors appear here automatically.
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

const HERO: Record<Status, { card: string; orb: string; orb2: string; ring: string; chip: string; label: string }> = {
  healthy: {
    card: "border-success/20 bg-gradient-to-br from-[#d9f6e7] via-[#eefbf4] to-white",
    orb: "bg-primary/35",
    orb2: "bg-[#7ee0b4]/30",
    ring: "ring-success/15",
    chip: "bg-success text-white",
    label: "All containers healthy",
  },
  watch: {
    card: "border-warning/25 bg-gradient-to-br from-[#ffe9c2] via-[#fff6e5] to-white",
    orb: "bg-[#ffb940]/35",
    orb2: "bg-[#ffd98a]/30",
    ring: "ring-warning/15",
    chip: "bg-warning text-white",
    label: "Needs a quick look",
  },
  critical: {
    card: "border-destructive/25 bg-gradient-to-br from-[#fdd5d0] via-[#fdeeec] to-white",
    orb: "bg-[#f97066]/35",
    orb2: "bg-[#fda29b]/30",
    ring: "ring-destructive/15",
    chip: "bg-destructive text-white",
    label: "Action needed",
  },
  offline: {
    card: "border-border bg-gradient-to-br from-[#ececec] via-[#f6f6f6] to-white",
    orb: "bg-[#bdbdbd]/30",
    orb2: "bg-[#d6d6d6]/30",
    ring: "ring-border",
    chip: "bg-offline text-white",
    label: "Containers offline",
  },
};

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
  const hero = HERO[overall];
  const tone = STATUS_TONE[overall];
  const healthyCount = statuses.filter((x) => x === "healthy").length;
  const headline =
    overall === "healthy"
      ? hero.label
      : overall === "offline"
        ? hero.label
        : `${attention.length} ${attention.length === 1 ? "container needs" : "containers need"} attention`;

  const inRange = (v: number | undefined, lo: number, hi: number) => v !== undefined && v >= lo && v <= hi;
  const kpis: { label: string; value: string; unit: string; sub: string; icon: LucideIcon; ok: boolean | null; badge: string }[] = [
    { label: t("kpi.stock"), value: stock.toFixed(2), unit: "t", sub: `${devices.length} containers`, icon: Package, ok: null, badge: "" },
    {
      label: t("kpi.temp"),
      value: temp?.toFixed(1) ?? "—",
      unit: "°C",
      sub: "Ideal 25–30 °C",
      icon: Thermometer,
      ok: temp === undefined ? null : inRange(temp, 25, 30),
      badge: temp === undefined ? "" : inRange(temp, 25, 30) ? "In range" : "Out of range",
    },
    {
      label: t("kpi.rh"),
      value: rh?.toFixed(0) ?? "—",
      unit: "%",
      sub: "Ideal 65–70%",
      icon: Droplets,
      ok: rh === undefined ? null : inRange(rh, 65, 70),
      badge: rh === undefined ? "" : inRange(rh, 65, 70) ? "In range" : "Out of range",
    },
    {
      label: t("kpi.alerts"),
      value: String(open.length),
      unit: "",
      sub: open.length ? `${critical} critical` : "All clear",
      icon: BellRing,
      ok: open.length === 0,
      badge: open.length === 0 ? "All clear" : critical ? "Critical" : "Watch",
    },
  ];

  return (
    <section className={cn("relative overflow-hidden rounded-3xl border p-4 shadow-xs ring-4 sm:p-6", hero.card, hero.ring)} aria-label="Warehouse summary">
      <div aria-hidden className={cn("pointer-events-none absolute -right-16 -top-20 size-64 rounded-full blur-3xl", hero.orb)} />
      <div aria-hidden className={cn("pointer-events-none absolute -bottom-24 left-1/4 size-56 rounded-full blur-3xl", hero.orb2)} />

      <div className="relative flex flex-wrap items-center gap-x-4 gap-y-3">
        <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-2xl shadow-sm", hero.chip)}>
          <tone.icon className="size-5" strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-semibold leading-tight tracking-[-0.025em] text-ink">{headline}</p>
          <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
            <span className={cn("relative flex size-1.5 rounded-full", tone.dot)}>
              <span className={cn("absolute inset-0 rounded-full animate-[live-ping_2s_ease-out_infinite]", tone.dot)} />
            </span>
            Live · {healthyCount} of {devices.length} healthy
          </p>
        </div>
        <div className="flex items-center gap-1.5" aria-hidden>
          {devices.map((d) => (
            <span key={d.id} title={d.container.name} className={cn("h-2 w-8 rounded-full", STATUS_TONE[health.get(d.id)!.status].dot)} />
          ))}
        </div>
      </div>

      <dl className="relative mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Summary">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-white/70 bg-white/70 p-4 shadow-xs backdrop-blur-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[12.5px] text-muted-foreground">{k.label}</dt>
              <span
                className={cn(
                  "flex size-7 items-center justify-center rounded-lg",
                  k.ok === false ? "bg-warning-soft text-warning" : "bg-primary-soft text-primary-strong",
                )}
              >
                <k.icon className="size-3.5" strokeWidth={2} />
              </span>
            </div>
            <dd className="mt-2 flex items-baseline gap-1">
              <span className="text-[28px] font-semibold leading-none tracking-[-0.035em] text-ink tabular">{k.value}</span>
              {k.unit && <span className="text-[13px] font-medium text-muted-foreground">{k.unit}</span>}
            </dd>
            <dd className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-subtle">
              {k.badge && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-px text-[11px] font-medium",
                    k.ok ? "bg-success-soft text-success" : critical && k.label === t("kpi.alerts") ? "bg-destructive-soft text-destructive" : "bg-warning-soft text-warning",
                  )}
                >
                  {k.badge}
                </span>
              )}
              <span>{k.sub}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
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
                  <span className="block truncate text-[13px] font-medium text-ink">{a.title}</span>
                  <span className="block truncate text-[12px] text-muted-foreground">
                    {d?.container.name} · {a.state === "open" ? "Open" : a.state === "acknowledged" ? "Acknowledged" : "Resolved"}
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
          {on.length} of {all.length} on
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
                      {meta.label} · {d.container.name}
                    </span>
                    <span className="block truncate text-[12px] text-muted-foreground">
                      {a.mode === "manual" ? "Manual override" : a.reason}
                    </span>
                  </span>
                  <span className="shrink-0 text-[11.5px] text-subtle tabular">since {formatTime(a.since)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">Everything is on standby. Relays switch on automatically when needed.</p>
      )}
      <p className="border-t px-5 py-3 text-[12px] text-subtle">
        {all.length - on.length} on standby ·{" "}
        <Link href="/automation" className="font-medium text-primary-strong hover:underline">
          Automation rules
        </Link>
      </p>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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
import { ArrowRight, CircleCheck, Map as MapIcon, MapPin, Move, Plus, X } from "lucide-react";

import { AddDeviceDialog } from "@/components/kosha/add-device-dialog";
import { DeviceTile } from "@/components/kosha/device-tile";
import { SeverityIcon, STATUS_TONE } from "@/components/kosha/status";
import { PageContainer, PageHeader, PageSkeleton } from "@/components/shell/page";
import { Button } from "@/components/ui/button";
import { ACTUATORS } from "@/lib/catalog";
import { latestReadings, pick } from "@/lib/health";
import { WAREHOUSE } from "@/lib/seed";
import { USERS, actions, healthOf, useKosha, useNow, useT, type KoshaState } from "@/lib/store";
import type { Device, Health } from "@/lib/types";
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

      <CurrentLocation />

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

function CurrentLocation() {
  const watch = useRef<number | null>(null);
  const [status, setStatus] = useState<"default" | "locating" | "live">("default");
  const [coordinates, setCoordinates] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => () => {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
  }, []);

  function toggleLocation() {
    if (watch.current !== null) {
      navigator.geolocation.clearWatch(watch.current);
      watch.current = null;
      setCoordinates(null);
      setStatus("default");
      setError("");
      return;
    }
    if (!navigator.geolocation) {
      setError("Live location is unavailable. Use HTTPS and allow location access.");
      return;
    }
    setError("");
    setStatus("locating");
    watch.current = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setCoordinates(`${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`);
        setStatus("live");
      },
      () => {
        if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
        watch.current = null;
        setCoordinates(null);
        setStatus("default");
        setError("Could not get live location. Check your browser location permission.");
      },
      { enableHighAccuracy: true, maximumAge: 10000 },
    );
  }

  return (
    <section className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3" aria-label="Current location">
      <MapPin className="size-4 shrink-0 text-primary-strong" />
      <div className="min-w-0 flex-1 text-[13px]" aria-live="polite">
        <p className="font-medium text-ink">{status === "live" ? "Live phone location" : "Default location"}</p>
        <p className="break-words text-muted-foreground">{coordinates ?? WAREHOUSE.location}</p>
        {error && <p className="mt-1 text-destructive">{error}</p>}
      </div>
      <Button variant="outline" size="sm" onClick={toggleLocation}>
        {status === "default" ? "Use live location" : status === "locating" ? "Cancel" : "Stop"}
      </Button>
    </section>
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
  const banners = attention
    .map((d) => ({ d, h: health.get(d.id)! }))
    .map((x) => ({ ...x, key: `ov:${x.d.id}:${x.h.status}:${x.h.reasons[0]?.code}` }))
    .filter((x) => !s.dismissed.includes(x.key));

  const kpis = [
    { label: t("kpi.stock"), value: stock.toFixed(2), unit: "t", sub: `${devices.length} containers` },
    { label: t("kpi.temp"), value: temp?.toFixed(1) ?? "—", unit: "°C", sub: "Ideal 25–30 °C" },
    { label: t("kpi.rh"), value: rh?.toFixed(0) ?? "—", unit: "%", sub: "Ideal 65–70%" },
    { label: t("kpi.alerts"), value: String(open.length), unit: "", sub: open.length ? `${open.filter((a) => a.severity === "critical").length} critical` : "All clear" },
  ];

  return (
    <>
      {banners.length > 0 && (
        <div className="mb-4 space-y-2">
          {banners.map(({ d, h, key }) => {
            const tone = STATUS_TONE[h.status];
            const short = (h.reasons[0]?.text ?? "").split(" · ").slice(0, 2).join(" · ");
            const running = d.actuators.filter((a) => a.on).map((a) => ACTUATORS[a.kind].short);
            return (
              <div key={key} role="status" className={cn("flex items-center gap-3 rounded-xl border py-2 pl-4 pr-2", tone.border, tone.bg)}>
                <tone.icon className={cn("size-4 shrink-0", tone.text)} strokeWidth={2} />
                <p className="min-w-0 flex-1 truncate text-[13px]">
                  <span className="font-medium text-ink">{d.container.name}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · {short}
                    {running.length > 0 && ` · ${running.join(", ")} on`}
                  </span>
                </p>
                <Button variant="ghost" size="xs" className="shrink-0" onClick={() => actions.select(d.id)}>
                  Review
                  <ArrowRight />
                </Button>
                <Button variant="ghost" size="icon-xs" className="shrink-0 text-muted-foreground" aria-label={`Dismiss ${d.container.name} notice`} onClick={() => actions.dismiss(key)}>
                  <X />
                </Button>
              </div>
            );
          })}
        </div>
      )}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border shadow-xs lg:grid-cols-4" aria-label="Summary">
        {kpis.map((k) => (
          <div key={k.label} className="bg-card p-5">
            <dt className="text-[12.5px] text-muted-foreground">{k.label}</dt>
            <dd className="mt-2 flex items-baseline gap-1">
              <span className="text-[26px] font-semibold leading-none tracking-[-0.035em] text-ink tabular">{k.value}</span>
              {k.unit && <span className="text-[13px] font-medium text-muted-foreground">{k.unit}</span>}
            </dd>
            <dd className="mt-1.5 text-[12px] text-subtle">{k.sub}</dd>
          </div>
        ))}
      </dl>
    </>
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

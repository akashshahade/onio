"use client";

import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { DoorOpen, LayoutPanelTop, Plus } from "lucide-react";
import { toast } from "sonner";

import { AddDeviceDialog } from "@/components/kosha/add-device-dialog";
import { LayoutEditor } from "@/components/kosha/layout-editor";
import { STATUS_TONE } from "@/components/kosha/status";
import { PageContainer, PageHeader, PageSkeleton } from "@/components/shell/page";
import { Button } from "@/components/ui/button";
import { ACTUATORS, fmt } from "@/lib/catalog";
import { latestReadings, pick } from "@/lib/health";
import { actions, bayLabel, healthOf, useKosha, useT, validBay, type KoshaState } from "@/lib/store";
import type { Device, Hall, Status } from "@/lib/types";
import { cn } from "@/lib/utils";

const TRAY = "tray";

export default function WarehousePage() {
  const s = useKosha();
  const t = useT();
  const [active, setActive] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor));

  if (!s) return <PageSkeleton />;

  const byBay = new Map(s.devices.filter((d) => validBay(s.halls, d.bay)).map((d) => [d.bay!, d]));
  const unassigned = s.devices.filter((d) => !validBay(s.halls, d.bay));
  const totalBays = s.halls.reduce((a, h) => a + h.rows * h.cols, 0);
  const counts = s.devices.reduce<Record<Status, number>>(
    (acc, d) => {
      acc[healthOf(s, d).status]++;
      return acc;
    },
    { healthy: 0, watch: 0, critical: 0, offline: 0 },
  );
  const activeDevice = s.devices.find((d) => d.id === active);

  function onDragStart(e: DragStartEvent) {
    setActive(String(e.active.id));
  }

  function onDragEnd(e: DragEndEvent) {
    setActive(null);
    if (!e.over || !s) return;
    const id = String(e.active.id);
    const target = e.over.id === TRAY ? null : String(e.over.id);
    const d = s.devices.find((x) => x.id === id);
    if (!d || d.bay === target) return;
    const swapped = target ? byBay.get(target) : undefined;
    actions.moveToBay(id, target);
    const name = t(d.container.name);
    toast.success(target ? t("{name} placed at {bay}", { name, bay: t(bayLabel(s.halls, target)) }) : t("{name} moved to Unassigned", { name }), {
      description: swapped ? t("Swapped with {name}.", { name: t(swapped.container.name) }) : undefined,
    });
  }

  return (
    <PageContainer className="max-w-[1360px]">
      <PageHeader
        title={t("warehouse.title")}
        description={t("A top-down view of your floor. Drag containers to match where they actually stand.")}
        actions={
          <>
            <LayoutEditor s={s}>
              <Button variant="outline">
                <LayoutPanelTop />
                {t("Edit layout")}
              </Button>
            </LayoutEditor>
            <AddDeviceDialog>
              <Button>
                <Plus />
                {t("common.addDevice")}
              </Button>
            </AddDeviceDialog>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-muted-foreground">
        {(Object.keys(counts) as Status[]).map((k) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", STATUS_TONE[k].dot)} />
            {t(`status.${k}`)}
            <span className="font-medium text-ink tabular">{counts[k]}</span>
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full border border-dashed border-subtle" />
          {t("Empty bays")}
          <span className="font-medium text-ink tabular">{totalBays - byBay.size}</span>
        </span>
      </div>

      <DndContext id="warehouse-dnd" sensors={sensors} collisionDetection={pointerWithin} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActive(null)}>
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
          <div className="min-w-0 space-y-5">
            {s.halls.map((h) => (
              <HallPlan key={h.id} s={s} hall={h} byBay={byBay} />
            ))}
          </div>
          <Tray s={s} devices={unassigned} />
        </div>
        <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(.2,.8,.2,1)" }}>
          {activeDevice ? <BayCard s={s} device={activeDevice} overlay /> : null}
        </DragOverlay>
      </DndContext>
    </PageContainer>
  );
}

function HallPlan({ s, hall, byBay }: { s: KoshaState; hall: Hall; byBay: Map<string, Device> }) {
  const t = useT();
  const used = [...byBay.keys()].filter((k) => k.startsWith(`${hall.id}:`)).length;
  return (
    <section className="rounded-2xl border bg-card shadow-xs">
      <div className="flex items-center justify-between gap-3 border-b px-5 py-3.5">
        <div>
          <h2 className="text-[14px] font-semibold text-ink">{t(hall.name)}</h2>
          <p className="text-[12.5px] text-muted-foreground tabular">
            {t("{rows} × {cols} bays · {used} occupied", { rows: hall.rows, cols: hall.cols, used })}
          </p>
        </div>
      </div>
      <div className="overflow-x-auto p-4 md:p-6">
        <div className="relative min-w-fit rounded-xl border border-[#e5e5e5] bg-canvas bg-dots p-4 pb-9 md:p-5 md:pb-10">
          <div className="grid gap-3" style={{ gridTemplateColumns: `20px repeat(${hall.cols}, minmax(150px, 1fr))` }}>
            <span />
            {Array.from({ length: hall.cols }, (_, c) => (
              <span key={c} className="text-center font-mono text-[11px] text-subtle">
                {c + 1}
              </span>
            ))}
            {Array.from({ length: hall.rows }, (_, r) => (
              <Row key={r} s={s} hall={hall} r={r} byBay={byBay} />
            ))}
          </div>
          <span className="absolute bottom-0 left-1/2 flex -translate-x-1/2 translate-y-1/2 items-center gap-1.5 rounded-full border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground shadow-xs">
            <DoorOpen className="size-3" />
            {t("Entrance")}
          </span>
        </div>
      </div>
    </section>
  );
}

function Row({ s, hall, r, byBay }: { s: KoshaState; hall: Hall; r: number; byBay: Map<string, Device> }) {
  return (
    <>
      <span className="flex items-center justify-center font-mono text-[11px] text-subtle">{String.fromCharCode(65 + r)}</span>
      {Array.from({ length: hall.cols }, (_, c) => {
        const id = `${hall.id}:${r}-${c}`;
        return <Bay key={id} id={id} code={`${String.fromCharCode(65 + r)}${c + 1}`} s={s} device={byBay.get(id)} />;
      })}
    </>
  );
}

function Bay({ id, code, s, device }: { id: string; code: string; s: KoshaState; device?: Device }) {
  const { setNodeRef, isOver, active } = useDroppable({ id });
  const t = useT();
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "relative aspect-square rounded-xl transition-colors",
        !device && "border border-dashed border-[#d4d4d4] bg-background/50",
        isOver && "ring-2 ring-primary/50 ring-offset-2 ring-offset-canvas",
        isOver && !device && "border-primary/50 bg-primary-soft/60",
      )}
    >
      {device ? (
        <DraggableBayCard s={s} device={device} />
      ) : (
        <div className="flex h-full flex-col justify-between p-3">
          <span className="font-mono text-[11px] text-subtle">{code}</span>
          <span className="self-center pb-6 text-[12px] text-subtle">{t(active ? "Drop here" : "Empty")}</span>
        </div>
      )}
    </div>
  );
}

function DraggableBayCard({ s, device }: { s: KoshaState; device: Device }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: device.id });
  return (
    <div ref={setNodeRef} {...attributes} {...listeners} className={cn("h-full touch-none", isDragging && "opacity-30")}>
      <BayCard s={s} device={device} />
    </div>
  );
}

function BayCard({ s, device, overlay }: { s: KoshaState; device: Device; overlay?: boolean }) {
  const t = useT();
  const h = healthOf(s, device);
  const tone = STATUS_TONE[h.status];
  const r = latestReadings(device, s.series[device.id]);
  const label = bayLabel(s.halls, device.bay);
  const code = label === "Unassigned" ? "—" : label.split("· ").pop();
  const vals = [
    { k: "temperature" as const, v: pick(device, r, "temperature", "core"), u: "°", l: "Core" },
    { k: "temperature" as const, v: pick(device, r, "temperature", "top"), u: "°", l: "Top" },
    { k: "h2s" as const, v: pick(device, r, "h2s"), u: "", l: "H₂S ppm" },
  ].filter((x) => x.v !== undefined);

  return (
    <button
      type="button"
      onClick={() => actions.select(device.id)}
      aria-label={t("{name}, {status}. Open details or drag to move", { name: t(device.container.name), status: t(`status.${h.status}`) })}
      className={cn(
        "flex h-full w-full cursor-grab flex-col rounded-xl border bg-background p-3 text-left shadow-xs transition-[box-shadow,border-color] hover:shadow-md active:cursor-grabbing",
        h.status !== "healthy" && tone.border,
        h.status === "watch" && "bg-[linear-gradient(180deg,#fffaf0_0%,#fff_60%)]",
        h.status === "critical" && "bg-[linear-gradient(180deg,#fff4f3_0%,#fff_60%)]",
        overlay && "rotate-[1.5deg] cursor-grabbing shadow-lg",
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-subtle">{code}</span>
        <span className={cn("flex items-center gap-1 text-[11px] font-medium", tone.text)}>
          <span className={cn("size-1.5 rounded-full", tone.dot)} />
          {t(`status.${h.status}`)}
        </span>
      </span>
      <span className="mt-1.5 truncate text-[13.5px] font-semibold tracking-[-0.015em] text-ink">{t(device.container.name)}</span>
      <span className="truncate text-[11.5px] text-muted-foreground">{t(device.container.variety)}</span>
      <span className="mt-auto grid grid-cols-3 gap-1 pt-2">
        {vals.map((x) => (
          <span key={x.l} className="min-w-0">
            <span className="block truncate text-[14px] font-semibold leading-tight tracking-[-0.02em] text-ink tabular">
              {fmt(x.k, x.v)}
              <span className="text-[10.5px] font-medium text-muted-foreground">{x.u}</span>
            </span>
            <span className="block truncate text-[10.5px] text-subtle">{t(x.l)}</span>
          </span>
        ))}
      </span>
      <span className="mt-2 flex items-center gap-1">
        {device.actuators.map((a) => {
          const meta = ACTUATORS[a.kind];
          return (
            <span
              key={a.id}
              title={t(a.on ? "{label} on" : "{label} off", { label: t(meta.label) })}
              className={cn("flex size-5 items-center justify-center rounded-md", a.on ? "bg-primary-soft text-primary-strong" : "text-[#c7c7c7]")}
            >
              <meta.icon className="size-3" strokeWidth={2} />
            </span>
          );
        })}
      </span>
    </button>
  );
}

function Tray({ s, devices }: { s: KoshaState; devices: Device[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: TRAY });
  const t = useT();
  return (
    <aside
      ref={setNodeRef}
      className={cn("h-fit rounded-2xl border bg-card shadow-xs transition-colors xl:sticky xl:top-20", isOver && "border-primary/50 bg-primary-soft/40")}
      aria-label={t("Unassigned modules")}
    >
      <div className="border-b px-5 py-3.5">
        <h2 className="text-[14px] font-semibold text-ink">{t("Unassigned")}</h2>
        <p className="text-[12.5px] text-muted-foreground">{t("New modules land here. Drag one onto a bay.")}</p>
      </div>
      <div className="space-y-2.5 p-3">
        {devices.length ? (
          devices.map((d) => (
            <div key={d.id} className="h-[150px]">
              <DraggableBayCard s={s} device={d} />
            </div>
          ))
        ) : (
          <div className="rounded-xl border border-dashed px-4 py-6 text-center">
            <p className="text-[12.5px] text-muted-foreground">{t("All modules are placed.")}</p>
            <AddDeviceDialog>
              <Button variant="link" size="sm" className="mt-1 h-auto text-[12.5px]">
                {t("Pair a new module")}
              </Button>
            </AddDeviceDialog>
          </div>
        )}
      </div>
    </aside>
  );
}

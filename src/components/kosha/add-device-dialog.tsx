"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ACTUATORS, VARIETIES, capacityKg } from "@/lib/catalog";
import { STANDARD_CHANNELS, standardActuators } from "@/lib/seed";
import type { Vars } from "@/lib/i18n";
import { actions, useKosha, useT } from "@/lib/store";
import type { ActuatorKind, Channel, Device } from "@/lib/types";

const SENSOR_OPTIONS = [
  { id: "sht", label: "2 × SHT40 probes", help: "Core and top temperature and humidity" },
  { id: "h2s", label: "H₂S odour sensor", help: "MQ-136, detects spoilage gases" },
  { id: "co2", label: "CO₂ sensor", help: "Optional, respiration and airflow" },
  { id: "nh3", label: "NH₃ sensor", help: "Optional, ammonia from decay" },
] as const;

type SensorId = (typeof SENSOR_OPTIONS)[number]["id"];

function initial(nextId: string) {
  return {
    id: nextId,
    code: "",
    name: "",
    variety: VARIETIES[0],
    load: String(capacityKg({ l: 5, w: 5, h: 6 })),
    sensors: { sht: true, h2s: true, co2: false, nh3: false } as Record<SensorId, boolean>,
    relays: { fan: true, cooling: true, uvc: true } as Record<ActuatorKind, boolean>,
  };
}

export function AddDeviceDialog({ children }: { children: React.ReactNode }) {
  const s = useKosha();
  const t = useT();
  const router = useRouter();
  const nums = (s?.devices ?? []).map((d) => Number(d.id.replace(/\D/g, ""))).filter(Boolean);
  const nextId = `KSH-${Math.max(1043, ...nums) + 1}`;
  const nextName = `Container ${String.fromCharCode(65 + Math.floor((s?.devices.length ?? 0) / 4))}${((s?.devices.length ?? 0) % 4) + 1}`;

  const [open, setOpen] = useState(false);
  const [f, setF] = useState(() => initial(nextId));
  const [error, setError] = useState<{ text: string; vars?: Vars } | null>(null);

  function onOpenChange(o: boolean) {
    if (o) {
      setF({ ...initial(nextId), name: nextName });
      setError(null);
    }
    setOpen(o);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!s) return;
    const id = f.id.trim().toUpperCase();
    if (!/^KSH-\d{4}$/.test(id)) return setError({ text: "Module ID looks like KSH-1044. You'll find it on the label under the lid." });
    if (s.devices.some((d) => d.id === id)) return setError({ text: "{id} is already paired.", vars: { id } });
    if (!/^\d{6}$/.test(f.code)) return setError({ text: "Enter the 6-digit pairing code shown on the module label." });
    if (!f.name.trim()) return setError({ text: "Give the container a name so your team can find it." });
    const load = Number(f.load);
    if (!Number.isFinite(load) || load <= 0 || load > 10000) return setError({ text: "Load should be between 1 and 10,000 kg." });
    if (!f.sensors.sht && !f.sensors.h2s && !f.sensors.co2 && !f.sensors.nh3) return setError({ text: "Select at least one sensor." });

    const now = Date.now();
    const channels: Channel[] = [
      ...(f.sensors.sht ? STANDARD_CHANNELS.filter((c) => c.kind !== "h2s") : []),
      ...(f.sensors.h2s ? [{ id: "h2s", kind: "h2s", probe: "air" } as Channel] : []),
      ...(f.sensors.co2 ? [{ id: "co2", kind: "co2", probe: "air" } as Channel] : []),
      ...(f.sensors.nh3 ? [{ id: "nh3", kind: "nh3", probe: "air" } as Channel] : []),
    ];
    const n = s.devices.length + 42;
    const device: Device = {
      id,
      model: "Onio Node S1",
      firmware: "1.4.2",
      container: { name: f.name.trim(), variety: f.variety, loadKg: load, dims: { l: 5, w: 5, h: 6 }, loadedOn: now },
      channels,
      actuators: standardActuators(now).filter((a) => f.relays[a.kind]),
      network: { type: "wifi", ssid: "Onio-WH1", rssi: -63, ip: `192.168.1.${n}`, mac: `24:6F:28:A1:4C:${n.toString(16).toUpperCase().padStart(2, "0")}` },
      bay: null,
      lastSeen: now,
      bootedAt: now - 2 * 60 * 1000,
      profile: "steady",
      seed: Math.floor(Math.random() * 1000),
    };
    actions.addDevice(device);
    setOpen(false);
    toast.success(t("{id} paired", { id }), {
      description: t("{name} is live. Place it on the warehouse map.", { name: t(device.container.name) }),
      action: { label: t("Open map"), onClick: () => router.push("/warehouse") },
    });
  }

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[520px]">
        <form onSubmit={submit} className="grid gap-5" noValidate>
          <DialogHeader>
            <DialogTitle>{t("Add a module")}</DialogTitle>
            <DialogDescription>
              {t("Power on the module near its container. It announces its sensors when it connects, and the dashboard builds its card automatically.")}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="dev-id">{t("Module ID")}</Label>
              <Input id="dev-id" value={f.id} onChange={(e) => set("id", e.target.value)} className="font-mono uppercase" autoComplete="off" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="dev-code">{t("Pairing code")}</Label>
              <Input
                id="dev-code"
                inputMode="numeric"
                maxLength={6}
                placeholder={t("6 digits")}
                value={f.code}
                onChange={(e) => set("code", e.target.value.replace(/\D/g, ""))}
                className="font-mono tracking-[0.2em]"
                autoComplete="off"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="dev-name">{t("Container name")}</Label>
              <Input id="dev-name" value={f.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="dev-load">{t("Load (kg)")}</Label>
              <Input id="dev-load" inputMode="numeric" value={f.load} onChange={(e) => set("load", e.target.value.replace(/\D/g, ""))} className="tabular" />
            </div>
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="dev-variety">{t("Variety")}</Label>
              <Select value={f.variety} onValueChange={(v) => set("variety", v)}>
                <SelectTrigger id="dev-variety" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VARIETIES.map((v) => (
                    <SelectItem key={v} value={v}>
                      {t(v)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-[13px] font-medium text-ink">{t("Sensors on this module")}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {SENSOR_OPTIONS.map((o) => (
                <label key={o.id} className="flex cursor-pointer gap-2.5 rounded-xl border px-3 py-2.5 transition-colors hover:bg-muted/50 has-[[data-state=checked]]:border-primary/40 has-[[data-state=checked]]:bg-primary-soft/40">
                  <Checkbox
                    checked={f.sensors[o.id]}
                    onCheckedChange={(v) => set("sensors", { ...f.sensors, [o.id]: v === true })}
                    className="mt-0.5"
                  />
                  <span>
                    <span className="block text-[13px] font-medium text-ink">{t(o.label)}</span>
                    <span className="block text-[12px] text-muted-foreground">{t(o.help)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-[13px] font-medium text-ink">{t("Relays wired")}</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(ACTUATORS) as ActuatorKind[]).map((k) => {
                const meta = ACTUATORS[k];
                return (
                  <label key={k} className="flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] transition-colors hover:bg-muted/50 has-[[data-state=checked]]:border-primary/40 has-[[data-state=checked]]:bg-primary-soft/40">
                    <Checkbox checked={f.relays[k]} onCheckedChange={(v) => set("relays", { ...f.relays, [k]: v === true })} />
                    <meta.icon className="size-3.5 text-muted-foreground" />
                    {t(meta.label)}
                  </label>
                );
              })}
            </div>
          </fieldset>

          {error && (
            <p role="alert" className="rounded-lg bg-destructive-soft px-3 py-2 text-[12.5px] text-destructive">
              {t(error.text, error.vars)}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {t("Cancel")}
            </Button>
            <Button type="submit">{t("Pair module")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

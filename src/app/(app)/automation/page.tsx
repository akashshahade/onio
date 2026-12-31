"use client";

import { useState } from "react";
import { RotateCcw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { ActuatorRow } from "@/components/kosha/actuator-row";
import { StatusPill } from "@/components/kosha/status";
import { PageContainer, PageHeader, PageSkeleton } from "@/components/shell/page";
import { Button } from "@/components/ui/button";
import { ACTUATORS } from "@/lib/catalog";
import { DEFAULT_AUTOMATION } from "@/lib/seed";
import { actions, healthOf, useKosha, useT, type KoshaState } from "@/lib/store";
import type { ActuatorKind, AutomationRules } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function AutomationPage() {
  const s = useKosha();
  if (!s) return <PageSkeleton />;
  return <AutomationEditor s={s} />;
}

function Num({
  value,
  onChange,
  step = 1,
  min,
  max,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min: number;
  max: number;
  label: string;
}) {
  return (
    <input
      type="number"
      aria-label={label}
      value={value}
      step={step}
      min={min}
      max={max}
      onChange={(e) => {
        const v = Number(e.target.value);
        if (Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v)));
      }}
      className="mx-1 inline-block h-7 w-16 rounded-md border border-input bg-background px-2 text-center text-[13px] font-medium text-ink shadow-xs outline-none tabular focus:border-primary/60 focus:ring-[3px] focus:ring-primary/12"
    />
  );
}

function AutomationEditor({ s }: { s: KoshaState }) {
  const t = useT();
  const [draft, setDraft] = useState<AutomationRules>(s.automation);
  const dirty = JSON.stringify(draft) !== JSON.stringify(s.automation);
  const set = <K extends keyof AutomationRules>(k: K, p: Partial<AutomationRules[K]>) => setDraft((d) => ({ ...d, [k]: { ...d[k], ...p } }));
  const line = (text: string, input: React.ReactNode) => {
    const [before, after = ""] = t(text).split("{v}");
    return (
      <>
        {before}
        {input}
        {after}
      </>
    );
  };

  const rules: { kind: ActuatorKind; lines: React.ReactNode[]; note: string }[] = [
    {
      kind: "fan",
      lines: [
        line("Turn on when temperature >{v}°C", <Num label={t("Fan on temperature")} value={draft.fan.tempOn} step={0.5} min={20} max={40} onChange={(v) => set("fan", { tempOn: v })} />),
      ],
      note: "Fan and cooling pad switch together. They turn off when temperature is back at or below the limit.",
    },
    {
      kind: "cooling",
      lines: [
        line("Turn on when temperature >{v}°C", <Num label={t("Cooling on temperature")} value={draft.cooling.tempOn} step={0.5} min={20} max={40} onChange={(v) => set("cooling", { tempOn: v })} />),
      ],
      note: "Uses the warmer of the core and top probes.",
    },
    {
      kind: "uvc",
      lines: [
        line("Turn on when humidity >{v}%", <Num label={t("UV-C on humidity")} value={draft.uvc.rhOn} min={50} max={90} onChange={(v) => set("uvc", { rhOn: v })} />),
        line("or gas rises{v}% above the rolling baseline", <Num label={t("UV-C gas spike")} value={draft.uvc.gasSpikePercent} min={10} max={80} onChange={(v) => set("uvc", { gasSpikePercent: v })} />),
      ],
      note: "Baseline is the last 20 gas readings. Wire the lid switch so the lamp never runs with the lid open.",
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title={t("nav.automation")}
        description={t("Each module runs these rules on its own relays, so equipment keeps working even when the internet drops.")}
        actions={
          <>
            <Button variant="outline" onClick={() => setDraft(DEFAULT_AUTOMATION)} disabled={JSON.stringify(draft) === JSON.stringify(DEFAULT_AUTOMATION)}>
              <RotateCcw />
              {t("Reset to defaults")}
            </Button>
            <Button
              disabled={!dirty}
              onClick={() => {
                actions.setAutomation(draft);
                const n = s.devices.length;
                toast.success(t("Rules saved"), { description: t(n === 1 ? "Sent to {n} module." : "Sent to {n} modules.", { n }) });
              }}
            >
              {t("Save rules")}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {rules.map((r) => {
          const meta = ACTUATORS[r.kind];
          return (
            <section key={r.kind} className="flex flex-col rounded-2xl border bg-card shadow-xs">
              <div className="flex items-start gap-3 border-b px-5 py-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-strong">
                  <meta.icon className="size-[18px]" strokeWidth={1.8} />
                </span>
                <div>
                  <h2 className="text-[14px] font-semibold text-ink">{t(meta.label)}</h2>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">{t(meta.purpose)}</p>
                </div>
              </div>
              <ol className="flex-1 space-y-2.5 px-5 py-4 text-[13px] leading-8 text-[#404040]">
                {r.lines.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ol>
              <p className="flex gap-2 border-t px-5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
                {t(r.note)}
              </p>
            </section>
          );
        })}
      </div>

      <h2 className="mb-3 mt-10 text-[16px] font-semibold tracking-[-0.02em] text-ink">{t("Right now")}</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        {s.devices.map((d) => (
          <section key={d.id} className="rounded-2xl border bg-card shadow-xs">
            <button type="button" onClick={() => actions.select(d.id)} className="flex w-full items-center justify-between gap-3 border-b px-5 py-3.5 text-left">
              <span>
                <span className="block text-[14px] font-semibold text-ink">{t(d.container.name)}</span>
                <span className="block font-mono text-[11.5px] text-subtle">{d.id}</span>
              </span>
              <StatusPill status={healthOf(s, d).status} size="sm" />
            </button>
            <div className={cn("divide-y px-5")}>
              {d.actuators.map((a) => (
                <ActuatorRow key={a.id} deviceId={d.id} a={a} compact />
              ))}
            </div>
          </section>
        ))}
      </div>
    </PageContainer>
  );
}

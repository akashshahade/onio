"use client";

import { useState } from "react";
import { RotateCcw, UserMinus, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { useAccount } from "@/components/auth/account-provider";
import { FieldRow, PageContainer, PageHeader, PageSkeleton, Section } from "@/components/shell/page";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { initials, type StorageType } from "@/lib/account";
import { LANGS } from "@/lib/i18n";
import { DEFAULT_THRESHOLDS } from "@/lib/seed";
import { actions, useKosha, useT, type KoshaState } from "@/lib/store";
import type { Lang, TeamMember, TeamRole, Thresholds } from "@/lib/types";
import { cn } from "@/lib/utils";

const SECTIONS = [
  ["general", "Warehouse"],
  ["thresholds", "Health thresholds"],
  ["notifications", "Notifications"],
  ["language", "Language"],
  ["team", "Team"],
  ["demo", "Demo data"],
] as const;

export default function SettingsPage() {
  const s = useKosha();
  if (!s) return <PageSkeleton />;
  return <Settings s={s} />;
}

function Unit({ value, onChange, unit, step = 1, label }: { value: number; onChange: (v: number) => void; unit: string; step?: number; label: string }) {
  return (
    <div className="relative w-[120px]">
      <Input
        type="number"
        step={step}
        aria-label={label}
        value={value}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (Number.isFinite(v)) onChange(v);
        }}
        className="pr-12 tabular"
      />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-muted-foreground">{unit}</span>
    </div>
  );
}

function Settings({ s }: { s: KoshaState }) {
  const t = useT();
  const { account, email, save } = useAccount();
  const [th, setTh] = useState<Thresholds>(s.thresholds);
  const [general, setGeneral] = useState(account.warehouse);
  const [notify, setNotify] = useState({ app: true, whatsapp: true, sms: true, email: true, quiet: false });
  const [removing, setRemoving] = useState<TeamMember | null>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ name: "", contact: "", role: "Supervisor" as Exclude<TeamRole, "Owner"> });
  const set = (k: keyof Thresholds) => (v: number) => setTh((p) => ({ ...p, [k]: v }));

  const thError =
    th.h2sWatch >= th.h2sCritical
      ? t("Odour watch level must be below the spoilage level.")
      : th.rhLow >= th.rhHigh || th.rhHigh >= th.rhCritical
        ? t("Humidity levels must go low < high < very high.")
        : th.tempLow >= th.tempHigh || th.tempHigh >= th.tempCritical
          ? t("Temperature levels must go low < warm < hot.")
          : th.coreDeltaWatch >= th.coreDeltaCritical
            ? t("Core warming must be below core heating.")
            : null;

  async function saveSettings() {
    if (thError) return toast.error(thError);
    if (general.name.trim().length < 2 || general.location.trim().length < 2) return toast.error(t("Enter a warehouse name and location."));
    actions.setThresholds(th);
    const result = await save({ warehouse: { name: general.name.trim(), location: general.location.trim(), storage: general.storage } });
    if (result.error) return toast.error(t("Could not save your account. Try again."));
    toast.success(t("Settings saved"), { description: t("Container status updates with the new thresholds.") });
  }

  async function addMember() {
    const name = draft.name.trim();
    const contact = draft.contact.trim();
    if (name.length < 2 || contact.length < 3) return toast.error(t("Enter a name and an email or phone number."));
    if (account.team.some((member) => member.contact.toLowerCase() === contact.toLowerCase())) return toast.error(t("That person is already on the team."));
    const member: TeamMember = { id: `tm-${Date.now()}`, initials: initials(name), name, contact, role: draft.role };
    const result = await save({ team: [...account.team, member] });
    if (result.error) return toast.error(t("Could not save your account. Try again."));
    setAdding(false);
    setDraft({ name: "", contact: "", role: "Supervisor" });
    toast.success(t("{name} added", { name }));
  }

  return (
    <PageContainer className="max-w-[1160px]">
      <div className="sticky top-14 z-20 -mx-4 -mt-6 mb-6 border-b bg-canvas/85 px-4 pb-4 pt-6 backdrop-blur-md md:-mx-8 md:-mt-8 md:px-8 md:pt-8">
        <PageHeader
          className="mb-0 md:mb-0"
          title={t("nav.settings")}
          description={t("Warehouse details, what counts as healthy, who gets notified and how.")}
          actions={<Button onClick={() => void saveSettings()}>{t("Save changes")}</Button>}
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-[180px_minmax(0,1fr)]">
        <nav aria-label={t("Settings sections")} className="-mx-4 flex gap-1 overflow-x-auto px-4 scrollbar-none lg:sticky lg:top-48 lg:mx-0 lg:h-fit lg:flex-col lg:px-0">
          {SECTIONS.filter(([id]) => id !== "demo" || s.role === "admin").map(([id, label]) => (
            <a key={id} href={`#${id}`} className="shrink-0 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-ink">
              {t(label)}
            </a>
          ))}
        </nav>

        <div className="min-w-0 space-y-5">
          <Section id="general" title={t("Warehouse")}>
            <FieldRow label={t("Name")} htmlFor="wh-name">
              <Input id="wh-name" value={general.name} onChange={(e) => setGeneral({ ...general, name: e.target.value })} className="max-w-sm" />
            </FieldRow>
            <FieldRow label={t("Location")} htmlFor="wh-loc">
              <Input id="wh-loc" value={general.location} onChange={(e) => setGeneral({ ...general, location: e.target.value })} className="max-w-sm" />
            </FieldRow>
            <FieldRow label={t("Storage type")} help={t("Sets sensible default thresholds for the climate inside.")}>
              <Select value={general.storage} onValueChange={(v) => setGeneral({ ...general, storage: v as StorageType })}>
                <SelectTrigger className="w-full max-w-sm" aria-label={t("Storage type")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ambient">{t("Ambient, naturally ventilated")}</SelectItem>
                  <SelectItem value="forced">{t("Ambient, forced ventilation")}</SelectItem>
                  <SelectItem value="cold">{t("Cold storage, 0–4 °C")}</SelectItem>
                </SelectContent>
              </Select>
            </FieldRow>
            <FieldRow label={t("Default container")} help={t("Used for capacity estimates on the map.")}>
              <p className="flex h-9 items-center text-[13px] text-ink tabular">5 × 5 × 6 ft · {t("about {n} t of cured onion", { n: 2.75 })}</p>
            </FieldRow>
          </Section>

          <Section
            id="thresholds"
            title={t("Health thresholds")}
            description={t("Ideal for ambient onion storage: 25–30 °C and 65–70% RH.")}
            action={
              <Button variant="ghost" size="sm" onClick={() => setTh(DEFAULT_THRESHOLDS)}>
                <RotateCcw />
                {t("Recommended")}
              </Button>
            }
          >
            <FieldRow label={t("Odour (H₂S)")} help={t("Rotting bulbs release sulphur gases long before you can see the damage.")}>
              <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-muted-foreground">
                <span className="w-16">{t("status.watch")}</span>
                <Unit label={t("Odour watch")} value={th.h2sWatch} step={0.1} unit="ppm" onChange={set("h2sWatch")} />
                <span className="w-16 sm:ml-3">{t("status.critical")}</span>
                <Unit label={t("Odour spoilage")} value={th.h2sCritical} step={0.1} unit="ppm" onChange={set("h2sCritical")} />
              </div>
            </FieldRow>
            <FieldRow label={t("Core vs top")} help={t("A core much warmer than the surface often means rot inside the pile.")}>
              <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-muted-foreground">
                <span className="w-16">{t("status.watch")}</span>
                <Unit label={t("Core warming")} value={th.coreDeltaWatch} step={0.5} unit="°C" onChange={set("coreDeltaWatch")} />
                <span className="w-16 sm:ml-3">{t("status.critical")}</span>
                <Unit label={t("Core heating")} value={th.coreDeltaCritical} step={0.5} unit="°C" onChange={set("coreDeltaCritical")} />
              </div>
            </FieldRow>
            <FieldRow label={t("Humidity")} help={t("Too humid invites sprouting and mould; too dry causes weight loss.")}>
              <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-muted-foreground">
                <span className="w-16">{t("Low")}</span>
                <Unit label={t("Humidity low")} value={th.rhLow} unit="%" onChange={set("rhLow")} />
                <span className="w-16 sm:ml-3">{t("High")}</span>
                <Unit label={t("Humidity high")} value={th.rhHigh} unit="%" onChange={set("rhHigh")} />
                <span className="w-16 sm:ml-3">{t("Very high")}</span>
                <Unit label={t("Humidity very high")} value={th.rhCritical} unit="%" onChange={set("rhCritical")} />
              </div>
            </FieldRow>
            <FieldRow label={t("Temperature")}>
              <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-muted-foreground">
                <span className="w-16">{t("Low")}</span>
                <Unit label={t("Temperature low")} value={th.tempLow} unit="°C" onChange={set("tempLow")} />
                <span className="w-16 sm:ml-3">{t("Warm")}</span>
                <Unit label={t("Temperature warm")} value={th.tempHigh} unit="°C" onChange={set("tempHigh")} />
                <span className="w-16 sm:ml-3">{t("Hot")}</span>
                <Unit label={t("Temperature hot")} value={th.tempCritical} unit="°C" onChange={set("tempCritical")} />
              </div>
            </FieldRow>
            {thError && <p className="px-5 py-3 text-[12.5px] text-destructive md:px-6">{thError}</p>}
          </Section>

          <Section id="notifications" title={t("Notifications")} description={t("Spoilage alerts go everywhere. Info events stay in the app.")}>
            {(
              [
                ["app", "In-app", t("All alerts and equipment events")],
                ["whatsapp", "WhatsApp", account.phone ? t("{phone} · warning and above", { phone: account.phone }) : t("Add a phone number on your profile")],
                ["sms", "SMS", account.phone ? t("{phone} · spoilage only", { phone: account.phone }) : t("Add a phone number on your profile")],
                ["email", "Email", t("{email} · daily digest at 08:00", { email })],
              ] as const
            ).map(([k, label, help]) => (
              <FieldRow key={k} label={t(label)} help={help}>
                <Switch checked={notify[k]} onCheckedChange={(v) => setNotify({ ...notify, [k]: v })} aria-label={t(label)} />
              </FieldRow>
            ))}
            <FieldRow label={t("Quiet hours")} help={t("22:00 – 06:00. Spoilage alerts still come through.")}>
              <Switch checked={notify.quiet} onCheckedChange={(v) => setNotify({ ...notify, quiet: v })} aria-label={t("Quiet hours")} />
            </FieldRow>
          </Section>

          <Section id="language" title={t("Language")} description={t("The whole app, including container names and alerts, switches to your language.")}>
            <div className="px-5 py-4 md:px-6">
              <RadioGroup value={s.lang} onValueChange={(v) => actions.setLang(v as Lang)} className="grid gap-2 sm:grid-cols-3">
                {LANGS.map((l) => (
                  <label
                    key={l.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors hover:bg-muted/40",
                      s.lang === l.id && "border-primary/40 bg-primary-soft/40",
                    )}
                  >
                    <RadioGroupItem value={l.id} />
                    <span>
                      <span className="block text-[13.5px] font-medium text-ink">{l.native}</span>
                      <span className="block text-[12px] text-muted-foreground">{t(l.label)}</span>
                    </span>
                  </label>
                ))}
              </RadioGroup>
            </div>
          </Section>

          <Section
            id="team"
            title={t("Team")}
            action={
              <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
                <UserPlus />
                {t("Add member")}
              </Button>
            }
          >
            {account.team.map((m) => (
              <div key={m.id} className="flex items-center gap-3 px-5 py-3 md:px-6">
                <span className="flex size-8 items-center justify-center rounded-full bg-muted text-[12px] font-semibold text-ink">{m.initials}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-ink">{t(m.name)}</p>
                  <p className="truncate text-[12px] text-muted-foreground">{m.contact}</p>
                </div>
                <span className="hidden w-[5.5rem] shrink-0 text-right text-[12.5px] text-muted-foreground sm:block">{t(m.role)}</span>
                <span className="text-[12.5px] text-muted-foreground sm:hidden">{t(m.role)}</span>
                {m.role !== "Owner" ? (
                  <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive" onClick={() => setRemoving(m)} aria-label={t("Remove {name}", { name: t(m.name) })}>
                    <UserMinus />
                    <span className="hidden sm:inline">{t("Remove")}</span>
                  </Button>
                ) : (
                  <span className="hidden h-8 w-[5.75rem] sm:block" aria-hidden />
                )}
              </div>
            ))}
            {account.team.length <= 1 && (
              <p className="px-5 py-4 text-[13px] text-muted-foreground md:px-6">{t("No other team members. Invite someone to share this warehouse.")}</p>
            )}
          </Section>

          <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("Remove {name}?", { name: removing ? t(removing.name) : "" })}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("{name} will lose access to this warehouse. You can invite them again later.", { name: removing ? t(removing.name) : "" })}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => {
                    if (!removing) return;
                    const name = removing.name;
                    void save({ team: account.team.filter((member) => member.id !== removing.id) }).then((result) => {
                      if (result.error) toast.error(t("Could not save your account. Try again."));
                      else toast.success(t("{name} removed", { name: t(name) }));
                    });
                  }}
                >
                  {t("Remove member")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Dialog open={adding} onOpenChange={setAdding}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("Add a team member")}</DialogTitle>
                <DialogDescription>{t("They will appear on this warehouse team. Share the sign-in link with them separately.")}</DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="member-name">{t("Full name")}</Label>
                  <Input id="member-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="member-contact">{t("Contact")}</Label>
                  <Input id="member-contact" value={draft.contact} onChange={(e) => setDraft({ ...draft, contact: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("Role")}</Label>
                  <Select value={draft.role} onValueChange={(value) => setDraft({ ...draft, role: value as Exclude<TeamRole, "Owner"> })}>
                    <SelectTrigger className="w-full" aria-label={t("Role")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Supervisor">{t("Supervisor")}</SelectItem>
                      <SelectItem value="Field staff">{t("Field staff")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAdding(false)}>
                  {t("Cancel")}
                </Button>
                <Button onClick={() => void addMember()}>{t("Add member")}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {s.role === "admin" && (
          <Section id="demo" title={t("Demo data")} description={t("This dashboard runs on simulated modules until your backend is connected.")}>
            <FieldRow label={t("Reset demo")} help={t("Restores the original two containers, layout and settings.")}>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline">{t("Reset demo data")}</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t("Reset the demo?")}</AlertDialogTitle>
                    <AlertDialogDescription>{t("Added modules, layout changes, thresholds and rules return to their defaults.")}</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      onClick={() => {
                        actions.resetDemo();
                        setTh(DEFAULT_THRESHOLDS);
                        toast.success(t("Demo reset"));
                      }}
                    >
                      {t("Reset")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </FieldRow>
          </Section>
          )}
        </div>
      </div>
    </PageContainer>
  );
}

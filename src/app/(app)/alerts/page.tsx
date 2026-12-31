"use client";

import Link from "next/link";
import { useState } from "react";
import { BellRing, CheckCheck, Mail, MessageCircle, MessageSquareText, PhoneCall, Settings2 } from "lucide-react";
import { toast } from "sonner";

import { SEVERITY_TONE, SeverityIcon } from "@/components/kosha/status";
import { PageContainer, PageHeader, PageSkeleton } from "@/components/shell/page";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { actions, bayLabel, useKosha, useNow, useT } from "@/lib/store";
import type { Alert, Severity } from "@/lib/types";
import { cn, formatDateTime, timeAgo } from "@/lib/utils";

type View = "open" | "acknowledged" | "resolved" | "all";

const VIEW_LABEL: Record<View, string> = { open: "Open", acknowledged: "Acknowledged", resolved: "Resolved", all: "All" };

export default function AlertsPage() {
  const s = useKosha();
  const t = useT();
  const now = useNow();
  const [view, setView] = useState<View>("open");
  const [severity, setSeverity] = useState<"all" | Severity>("all");
  const [device, setDevice] = useState("all");

  if (!s) return <PageSkeleton />;

  const count = (v: View) => s.alerts.filter((a) => v === "all" || a.state === v).length;
  const list = s.alerts.filter(
    (a) => (view === "all" || a.state === view) && (severity === "all" || a.severity === severity) && (device === "all" || a.deviceId === device),
  );
  const unread = s.alerts.some((a) => !a.read);

  return (
    <PageContainer>
      <PageHeader
        title={t("nav.alerts")}
        description={t("Everything the system noticed, newest first. Acknowledge an alert to let your team know someone is on it.")}
        actions={
          <>
            <Button variant="outline" disabled={!unread} onClick={actions.markAllRead}>
              <CheckCheck />
              {t("Mark all as read")}
            </Button>
            <Button asChild variant="outline">
              <Link href="/settings#notifications">
                <Settings2 />
                {t("Notification settings")}
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <Tabs value={view} onValueChange={(v) => setView(v as View)} className="min-w-0 flex-1">
              <TabsList variant="line" className="overflow-x-auto scrollbar-none">
                {(["open", "acknowledged", "resolved", "all"] as View[]).map((v) => (
                  <TabsTrigger key={v} value={v} className="capitalize">
                    {t(VIEW_LABEL[v])}
                    <span className="ml-1 text-[11.5px] text-subtle tabular">{count(v)}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <div className="flex gap-2">
              <Select value={severity} onValueChange={(v) => setSeverity(v as typeof severity)}>
                <SelectTrigger size="sm" aria-label={t("Severity")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All severities")}</SelectItem>
                  <SelectItem value="critical">{t("Critical")}</SelectItem>
                  <SelectItem value="warning">{t("Warning")}</SelectItem>
                  <SelectItem value="info">{t("Info")}</SelectItem>
                </SelectContent>
              </Select>
              <Select value={device} onValueChange={setDevice}>
                <SelectTrigger size="sm" aria-label={t("Container")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All containers")}</SelectItem>
                  {s.devices.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {t(d.container.name)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
            {list.length ? (
              <ul className="divide-y">
                {list.map((a) => (
                  <AlertRow key={a.id} a={a} now={Math.max(now, s.now)} name={s.devices.find((d) => d.id === a.deviceId)?.container.name ?? a.deviceId} bay={bayLabel(s.halls, s.devices.find((d) => d.id === a.deviceId)?.bay ?? null)} />
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center px-6 py-16 text-center">
                <span className="flex size-10 items-center justify-center rounded-full bg-success-soft text-success">
                  <CheckCheck className="size-5" />
                </span>
                <p className="mt-3 text-[14px] font-medium text-ink">{view === "open" ? t("No open alerts") : t("Nothing here")}</p>
                <p className="mt-1 max-w-xs text-[13px] text-muted-foreground">
                  {view === "open" ? t("You'll be notified the moment a container needs attention.") : t("Try a different filter.")}
                </p>
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl border bg-card shadow-xs">
            <div className="border-b px-5 py-3.5">
              <h2 className="text-[14px] font-semibold text-ink">{t("Delivery")}</h2>
              <p className="text-[12.5px] text-muted-foreground">{t("Where alerts reach your team.")}</p>
            </div>
            <ul className="divide-y text-[13px]">
              {[
                { icon: BellRing, name: "In-app", rule: "All alerts" },
                { icon: MessageCircle, name: "WhatsApp", rule: "Warning and above" },
                { icon: MessageSquareText, name: "SMS", rule: "Critical only" },
                { icon: Mail, name: "Email", rule: "Daily digest, 08:00" },
              ].map((c) => (
                <li key={c.name} className="flex items-center gap-3 px-5 py-3">
                  <c.icon className="size-4 text-muted-foreground" strokeWidth={1.8} />
                  <span className="flex-1 font-medium text-ink">{t(c.name)}</span>
                  <span className="text-[12px] text-muted-foreground">{t(c.rule)}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl border bg-card p-5 shadow-xs">
            <p className="flex items-center gap-2 text-[13px] font-medium text-ink">
              <PhoneCall className="size-4 text-muted-foreground" strokeWidth={1.8} />
              {t("Escalation")}
            </p>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
              {t("If a critical alert is not acknowledged within 15 minutes, Onio calls the shift supervisor.")}
            </p>
          </section>
        </aside>
      </div>
    </PageContainer>
  );
}

function AlertRow({ a, now, name, bay }: { a: Alert; now: number; name: string; bay: string }) {
  const t = useT();
  return (
    <li className={cn("flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start", !a.read && "bg-primary-soft/25")}>
      <SeverityIcon severity={a.severity} />
      <div className="min-w-0 flex-1">
        <button type="button" onClick={() => actions.select(a.deviceId)} className="text-left">
          <span className="flex items-center gap-2">
            <span className="text-[13.5px] font-medium text-ink hover:underline">{t(a.title)}</span>
            {!a.read && <span className="size-1.5 rounded-full bg-primary" aria-label={t("Unread")} />}
          </span>
        </button>
        <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">{t(a.detail)}</p>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[12px] text-subtle tabular">
          <span className={SEVERITY_TONE[a.severity].text}>{t(SEVERITY_TONE[a.severity].label)}</span>·<span>{t(name)}</span>·<span>{t(bay)}</span>·
          <span title={formatDateTime(a.ts)}>{timeAgo(a.ts, now)}</span>
        </p>
      </div>
      <div className="flex shrink-0 gap-2 sm:pt-0.5">
        {a.state === "open" && (
          <Button
            size="xs"
            variant="outline"
            onClick={() => {
              actions.ackAlert(a.id);
              toast.success(t("Acknowledged"), { description: t("Your team can see you're handling it.") });
            }}
          >
            {t("Acknowledge")}
          </Button>
        )}
        {a.state !== "resolved" ? (
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              actions.resolveAlert(a.id);
              toast.success(t("Marked as resolved"));
            }}
          >
            {t("Resolve")}
          </Button>
        ) : (
          <span className="text-[12px] text-subtle">{t("Resolved")}</span>
        )}
      </div>
    </li>
  );
}

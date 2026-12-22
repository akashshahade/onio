"use client";

import { useState } from "react";
import { Mail, MessageCircle, Phone, Plus } from "lucide-react";
import { toast } from "sonner";

import { PageContainer, PageHeader, PageSkeleton } from "@/components/shell/page";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useKosha, useT } from "@/lib/store";

const CONTACT = [
  { icon: Phone, title: "Call us", value: "1800 000 5674", sub: "Mon–Sat, 08:00–20:00 · toll-free" },
  { icon: MessageCircle, title: "WhatsApp", value: "+91 90000 05674", sub: "Usually replies in 10 min" },
  { icon: Mail, title: "Email", value: "help@onio.in", sub: "Replies within 4 hours" },
];

const FAQ = [
  {
    q: "What do Healthy, Watch and Spoilage mean?",
    a: "Healthy means every reading is inside your thresholds. Watch means something is drifting, such as rising odour or humidity, and is worth a look today. Spoilage means rot is likely under way and the container needs attention now.",
  },
  {
    q: "Will the fan keep working if the internet goes down?",
    a: "Yes. Automation rules run on the module itself. Readings are stored on the module for up to 72 hours and upload when the connection returns.",
  },
  {
    q: "Why does the odour reading look high right after a power cut?",
    a: "The H₂S sensor has a small heater that needs a few minutes to stabilise. Onio hides readings during warm-up so they don't trigger false alerts.",
  },
  {
    q: "Is the UV-C lamp safe for workers?",
    a: "UV-C runs in short cycles inside the closed container. Wire the lid switch to the interlock so the lamp turns off whenever the lid opens, and never look directly at the lamp.",
  },
  {
    q: "Where should the probes go?",
    a: "Push the core probe about 60 cm into the centre of the pile, where rot starts unnoticed. Place the top probe 10 cm below the surface to compare against.",
  },
];

const STATUS = ["Data ingestion", "Alerts and notifications", "WhatsApp and SMS delivery", "Firmware updates"];

export default function SupportPage() {
  const s = useKosha();
  const t = useT();
  const [topic, setTopic] = useState("offline");
  const [device, setDevice] = useState("none");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!s) return <PageSkeleton />;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (message.trim().length < 10) return setError("Tell us a little more so we can help, at least 10 characters.");
    setError(null);
    setMessage("");
    toast.success(t("Ticket {id} created", { id: "KS-2481" }), { description: t("We'll reply on WhatsApp and email. Average response: {n} min.", { n: 25 }) });
  }

  return (
    <PageContainer className="max-w-[1160px]">
      <PageHeader title={t("nav.support")} description={t("Real people who know onion storage. We speak English, Hindi and Marathi.")} />

      <div className="grid gap-4 md:grid-cols-3">
        {CONTACT.map((c) => (
          <div key={c.title} className="rounded-2xl border bg-card p-5 shadow-xs">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary-strong">
              <c.icon className="size-[18px]" strokeWidth={1.8} />
            </span>
            <p className="mt-4 text-[12.5px] text-muted-foreground">{t(c.title)}</p>
            <p className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-ink tabular">{c.value}</p>
            <p className="mt-1 text-[12px] text-subtle">{t(c.sub)}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <form onSubmit={submit} className="rounded-2xl border bg-card shadow-xs" noValidate>
          <div className="border-b px-5 py-4 md:px-6">
            <h2 className="text-[14.5px] font-semibold text-ink">{t("Raise a ticket")}</h2>
            <p className="text-[13px] text-muted-foreground">{t("We attach recent readings from the selected container automatically.")}</p>
          </div>
          <div className="grid gap-4 px-5 py-5 md:px-6 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="topic">{t("Topic")}</Label>
              <Select value={topic} onValueChange={setTopic}>
                <SelectTrigger id="topic" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="offline">{t("Module offline")}</SelectItem>
                  <SelectItem value="reading">{t("A reading looks wrong")}</SelectItem>
                  <SelectItem value="relay">{t("Fan, cooling pad or UV-C")}</SelectItem>
                  <SelectItem value="setup">{t("Installation and setup")}</SelectItem>
                  <SelectItem value="billing">{t("Billing")}</SelectItem>
                  <SelectItem value="other">{t("Something else")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ticket-device">{t("Container")}</Label>
              <Select value={device} onValueChange={setDevice}>
                <SelectTrigger id="ticket-device" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("Not about a container")}</SelectItem>
                  {s.devices.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {t(d.container.name)} · {d.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="msg">{t("What's happening?")}</Label>
              <Textarea
                id="msg"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t("For example: the core probe reads 4 °C higher than usual since this morning.")}
                aria-invalid={!!error}
                aria-describedby={error ? "msg-error" : undefined}
              />
              {error && (
                <p id="msg-error" className="text-[12px] text-destructive">
                  {t(error)}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 border-t px-5 py-3.5 md:px-6">
            <Button type="submit">{t("Send ticket")}</Button>
          </div>
        </form>

        <aside className="space-y-5">
          <section className="rounded-2xl border bg-card shadow-xs">
            <div className="flex items-center justify-between border-b px-5 py-3.5">
              <h2 className="text-[14px] font-semibold text-ink">{t("System status")}</h2>
              <span className="flex items-center gap-1.5 text-[12px] font-medium text-success">
                <span className="size-1.5 rounded-full bg-success" />
                {t("All good")}
              </span>
            </div>
            <ul className="divide-y text-[13px]">
              {STATUS.map((x) => (
                <li key={x} className="flex items-center justify-between px-5 py-2.5">
                  <span className="text-ink">{t(x)}</span>
                  <span className="text-[12px] text-muted-foreground">{t("Operational")}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl border bg-card p-5 shadow-xs">
            <p className="text-[13px] font-medium text-ink">{t("On-site visit")}</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
              {t("Technicians cover Nashik, Pune and Ahmednagar districts. Visits are free during your first season.")}
            </p>
          </section>
        </aside>
      </div>

      <section className="mt-8">
        <h2 className="mb-3 text-[16px] font-semibold tracking-[-0.02em] text-ink">{t("Common questions")}</h2>
        <div className="divide-y overflow-hidden rounded-2xl border bg-card shadow-xs">
          {FAQ.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[13.5px] font-medium text-ink transition-colors hover:bg-[#fafafa] md:px-6 [&::-webkit-details-marker]:hidden">
                {t(f.q)}
                <Plus className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-45" />
              </summary>
              <p className="max-w-3xl px-5 pb-4 text-[13px] leading-relaxed text-muted-foreground md:px-6">{t(f.a)}</p>
            </details>
          ))}
        </div>
      </section>
    </PageContainer>
  );
}

"use client";

import { useState } from "react";
import { ArrowUpCircle, Loader2, PlugZap, Radio, RefreshCw, Send } from "lucide-react";
import { toast } from "sonner";

import { CopyField, SecretInput } from "@/components/kosha/fields";
import { SignalBars } from "@/components/kosha/signal-bars";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { signalQuality } from "@/lib/catalog";
import { useKosha, useNow, useT, type KoshaState } from "@/lib/store";
import { formatDate, timeAgo } from "@/lib/utils";

export default function ConnectivityPage() {
  const s = useKosha();
  if (!s) return <PageSkeleton />;
  return <Connectivity s={s} />;
}

function bold(text: string, parts: Record<string, string>) {
  return text.split(/\{(\w+)\}/).map((part, i) => (i % 2 ? <strong key={i}>{parts[part]}</strong> : part));
}

function Connectivity({ s }: { s: KoshaState }) {
  const now = useNow();
  const t = useT();
  const admin = s.role === "admin";
  const [wifi, setWifi] = useState({ ssid: "Onio-WH1", security: "wpa2", password: "onion-store-2026", lte: false });
  const [mqtt, setMqtt] = useState({ host: "mqtt.onio.in", port: "8883", tls: true, prefix: "lasalgaon-1", user: "wh-lasalgaon-1", password: "onio-mqtt-demo", qos: "1" });
  const [report, setReport] = useState({ interval: "5", offline: "5", buffer: true });
  const [hook, setHook] = useState({ url: "", alerts: true, status: true, digest: false });
  const [ota, setOta] = useState({ auto: true, window: "02-04" });
  const [apiKey, setApiKey] = useState("ksk_live_8d2f71c94be04a6b9c3f");
  const [testing, setTesting] = useState(false);

  const hookError = hook.url && !/^https:\/\/[^\s/$.?#].[^\s]*$/i.test(hook.url) ? t("Webhook URLs must start with https://") : null;
  const portError = !/^\d{2,5}$/.test(mqtt.port) || Number(mqtt.port) > 65535 ? t("Enter a port between 1 and 65535") : null;
  const perHour = Math.round(s.devices.length * (3600 / Number(report.interval)));

  function testConnection() {
    if (portError) return toast.error(portError);
    setTesting(true);
    setTimeout(() => {
      setTesting(false);
      toast.info(t("Demo only"), { description: t("No connection to an MQTT broker was tested.") });
    }, 1100);
  }

  return (
    <PageContainer className="max-w-[1100px]">
      <PageHeader
        title={t("nav.connectivity")}
        description={
          admin
            ? t("How modules reach the cloud: local Wi-Fi, the MQTT broker, reporting rate, integrations and firmware.")
            : t("Wi-Fi your modules use and how well each one is connected.")
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Dialog>
              <DialogTrigger asChild><Button variant="outline">{t("Set up module Wi-Fi")}</Button></DialogTrigger>
              <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{t("Connect an ESP32 module")}</DialogTitle>
                  <DialogDescription>{t("The module scans Wi-Fi on its own setup page, not inside this app.")}</DialogDescription>
                </DialogHeader>
                <ol className="list-decimal space-y-3 pl-5 text-[13px] leading-relaxed">
                  <li>{t("Flash the starter Onio firmware and turn on the ESP32.")}</li>
                  <li>{bold(t("On your phone, join {ssid} using password {password}."), { ssid: "Onio-Setup-XXXX", password: "onio1234" })}</li>
                  <li>{bold(t("Open {url}, select your 2.4 GHz Wi-Fi and enter its password."), { url: "http://192.168.4.1" })}</li>
                  <li>{t("Enter the server URL, device ID and device key when available, then save. Reconnect your phone to your usual Wi-Fi.")}</li>
                </ol>
                <p className="text-[12px] text-muted-foreground">{t("For local testing only: the setup hotspot uses a shared password. USB setup in the app is not built yet.")}</p>
                <Button asChild variant="outline"><a href="http://192.168.4.1" target="_blank" rel="noreferrer">{t("Open module setup page")}</a></Button>
              </DialogContent>
            </Dialog>
            <Button
              onClick={() => {
                if (hookError || portError) return toast.error(t("Fix the highlighted fields first."));
                toast.info(t("Demo only"), { description: t("These settings are not sent to modules or saved to a server.") });
              }}
            >
              {t("Save changes")}
            </Button>
          </div>
        }
      />

      <p className="mb-4 rounded-xl border bg-card px-4 py-3 text-[13px] text-muted-foreground">
        {s.liveIds.length
          ? t("{n} module reporting live readings.", { n: s.liveIds.length })
          : t("No module has checked in yet. Demo readings stay on screen until a real ESP32 posts to this app.")}
      </p>

      <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border shadow-xs lg:grid-cols-4">
        {[
          { k: t("Cloud broker"), v: t("Connected"), sub: `${mqtt.host} · ${mqtt.tls ? "TLS" : t("No TLS")}`, dot: true },
          { k: t("Modules online"), v: `${s.devices.length}/${s.devices.length}`, sub: t("Over Wi-Fi") },
          { k: t("Messages / hour"), v: perHour.toLocaleString("en-IN"), sub: t("Every {n} s per module", { n: report.interval }) },
          { k: t("Round-trip"), v: "184 ms", sub: t("Median, last hour") },
        ].map((x) => (
          <div key={x.k} className="bg-card p-5">
            <p className="text-[12.5px] text-muted-foreground">{x.k}</p>
            <p className="mt-1.5 flex items-center gap-2 text-[20px] font-semibold tracking-[-0.025em] text-ink tabular">
              {x.dot && <span className="size-2 rounded-full bg-success" />}
              {x.v}
            </p>
            <p className="mt-0.5 truncate text-[12px] text-subtle">{x.sub}</p>
          </div>
        ))}
      </div>

      <div className="space-y-5">
        <Section title={t("Modules on the network")} description={t("Live link quality for each module.")}>
          {s.devices.map((d) => {
            const q = signalQuality(d.network.rssi);
            return (
              <div key={d.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3.5 md:px-6">
                <div className="min-w-[180px] flex-1">
                  <p className="text-[13px] font-medium text-ink">{t(d.container.name)}</p>
                  <p className="font-mono text-[11.5px] text-subtle">
                    {d.id}
                    {admin && ` · ${d.network.mac}`}
                  </p>
                </div>
                <span className="flex w-[150px] items-center gap-2 text-[12.5px] text-muted-foreground tabular">
                  <SignalBars rssi={d.network.rssi} />
                  {t(q.label)} · {d.network.rssi} dBm
                </span>
                <span className="w-[110px] font-mono text-[12px] text-muted-foreground">{d.network.ip}</span>
                <span className="w-[90px] text-[12.5px] text-muted-foreground tabular">{now ? timeAgo(d.lastSeen, Math.max(now, d.lastSeen)) : ""}</span>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => toast.info(t("Demo only"), { description: t("No module was pinged.") })}
                >
                  <Radio />
                  {t("Ping")}
                </Button>
              </div>
            );
          })}
        </Section>

        <Section title="Wi-Fi" description={t("Network the modules join on site.")}>
          <FieldRow label={t("Network name (SSID)")} htmlFor="ssid">
            <Input id="ssid" value={wifi.ssid} onChange={(e) => setWifi({ ...wifi, ssid: e.target.value })} className="max-w-sm" />
          </FieldRow>
          <FieldRow label={t("Security")} htmlFor="sec">
            <Select value={wifi.security} onValueChange={(v) => setWifi({ ...wifi, security: v })}>
              <SelectTrigger id="sec" className="w-full max-w-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="wpa2">WPA2-Personal</SelectItem>
                <SelectItem value="wpa3">WPA3-Personal</SelectItem>
                <SelectItem value="wpa2e">WPA2-Enterprise</SelectItem>
              </SelectContent>
            </Select>
          </FieldRow>
          <FieldRow label={t("Password")} htmlFor="wifi-pw" help={t("Sent to modules encrypted. Never shown in logs.")}>
            <SecretInput id="wifi-pw" value={wifi.password} onChange={(v) => setWifi({ ...wifi, password: v })} className="max-w-sm" />
          </FieldRow>
          <FieldRow label={t("Band")} help={t("ESP32 modules connect on 2.4 GHz only. Keep that band enabled on your router.")}>
            <p className="flex h-9 items-center text-[13px] text-ink">2.4 GHz</p>
          </FieldRow>
          <FieldRow label={t("4G backup")} help={t("Route data through an LTE modem when Wi-Fi drops.")}>
            <Switch checked={wifi.lte} onCheckedChange={(v) => setWifi({ ...wifi, lte: v })} aria-label={t("4G backup")} />
          </FieldRow>
        </Section>

        {admin ? (
          <>
        <Section
          title={t("Cloud (MQTT)")}
          description={t("Where modules publish readings.")}
          action={
            <Button variant="outline" size="sm" onClick={testConnection} disabled={testing}>
              {testing ? <Loader2 className="animate-spin" /> : <PlugZap />}
              {testing ? t("Testing") : t("Test connection")}
            </Button>
          }
        >
          <FieldRow label={t("Broker")} htmlFor="host">
            <div className="flex max-w-md gap-2">
              <Input id="host" value={mqtt.host} onChange={(e) => setMqtt({ ...mqtt, host: e.target.value })} className="flex-1 font-mono text-[12.5px]" />
              <Input
                aria-label={t("Port")}
                value={mqtt.port}
                onChange={(e) => setMqtt({ ...mqtt, port: e.target.value.replace(/\D/g, "") })}
                aria-invalid={!!portError}
                className="w-20 font-mono text-[12.5px] aria-[invalid=true]:border-destructive"
              />
            </div>
            {portError && <p className="mt-1.5 text-[12px] text-destructive">{portError}</p>}
          </FieldRow>
          <FieldRow label={t("TLS encryption")} help={t("Required for internet brokers. Turn off only on a closed local network.")}>
            <Switch checked={mqtt.tls} onCheckedChange={(v) => setMqtt({ ...mqtt, tls: v })} aria-label={t("TLS encryption")} />
            {!mqtt.tls && <p className="mt-2 text-[12px] text-warning">{t("Readings and credentials will travel unencrypted.")}</p>}
          </FieldRow>
          <FieldRow label={t("Topic")} help={t("Each module publishes here. Use it to subscribe from your own systems.")}>
            <div className="max-w-md">
              <CopyField label={t("Topic")} value={`onio/${mqtt.prefix}/+/telemetry`} />
            </div>
          </FieldRow>
          <FieldRow label={t("Username")} htmlFor="mq-user">
            <Input id="mq-user" value={mqtt.user} onChange={(e) => setMqtt({ ...mqtt, user: e.target.value })} className="max-w-sm font-mono text-[12.5px]" autoComplete="off" />
          </FieldRow>
          <FieldRow label={t("Password")} htmlFor="mq-pw">
            <SecretInput id="mq-pw" value={mqtt.password} onChange={(v) => setMqtt({ ...mqtt, password: v })} className="max-w-sm" />
          </FieldRow>
          <FieldRow label={t("Delivery")} help={t("At least once (QoS 1) is recommended so no reading is lost.")}>
            <Select value={mqtt.qos} onValueChange={(v) => setMqtt({ ...mqtt, qos: v })}>
              <SelectTrigger className="w-full max-w-sm" aria-label={t("Delivery")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">{t("At most once")} · QoS 0</SelectItem>
                <SelectItem value="1">{t("At least once")} · QoS 1</SelectItem>
              </SelectContent>
            </Select>
          </FieldRow>
        </Section>

        <Section title={t("Reporting")} description={t("How often modules send data.")}>
          <FieldRow label={t("Send readings every")} help={t("Faster updates use more data. 30 s is plenty for storage.")}>
            <Select value={report.interval} onValueChange={(v) => setReport({ ...report, interval: v })}>
              <SelectTrigger className="w-full max-w-sm" aria-label={t("Interval")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5">{t("{n} seconds", { n: 5 })} · {t("live demo")}</SelectItem>
                <SelectItem value="30">{t("{n} seconds", { n: 30 })}</SelectItem>
                <SelectItem value="60">{t("1 minute")}</SelectItem>
                <SelectItem value="300">{t("{n} minutes", { n: 5 })}</SelectItem>
              </SelectContent>
            </Select>
          </FieldRow>
          <FieldRow label={t("Mark offline after")} help={t("A module is flagged if nothing arrives for this long.")}>
            <Select value={report.offline} onValueChange={(v) => setReport({ ...report, offline: v })}>
              <SelectTrigger className="w-full max-w-sm" aria-label={t("Offline after")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2">{t("{n} minutes", { n: 2 })}</SelectItem>
                <SelectItem value="5">{t("{n} minutes", { n: 5 })}</SelectItem>
                <SelectItem value="10">{t("{n} minutes", { n: 10 })}</SelectItem>
              </SelectContent>
            </Select>
          </FieldRow>
          <FieldRow label={t("Store when offline")} help={t("Keeps up to 72 h of readings on the module and uploads them when the connection returns.")}>
            <Switch checked={report.buffer} onCheckedChange={(v) => setReport({ ...report, buffer: v })} aria-label={t("Store when offline")} />
          </FieldRow>
        </Section>

        <Section title={t("API and webhooks")} description={t("Connect Onio to your ERP, WhatsApp bot or spreadsheet.")}>
          <FieldRow label={t("API key")} help={t("Read-only access to readings and alerts. Treat it like a password.")}>
            <div className="flex max-w-md gap-2">
              <div className="min-w-0 flex-1">
                <CopyField label={t("API key")} value={apiKey} display={`${apiKey.slice(0, 9)}••••••••••••${apiKey.slice(-4)}`} />
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="icon" aria-label={t("Regenerate API key")}>
                    <RefreshCw />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t("Regenerate API key?")}</AlertDialogTitle>
                    <AlertDialogDescription>{t("The current key stops working immediately. Anything using it will need the new key.")}</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
                    <AlertDialogAction
                      variant="ink"
                      onClick={() => {
                        const bytes = crypto.getRandomValues(new Uint8Array(10));
                        setApiKey(`ksk_live_${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`);
                        toast.success(t("New API key created"));
                      }}
                    >
                      {t("Regenerate")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </FieldRow>
          <FieldRow label={t("Webhook URL")} htmlFor="hook" help={t("We POST a signed JSON event to this address.")}>
            <div className="flex max-w-md gap-2">
              <Input
                id="hook"
                placeholder="https://example.com/onio"
                value={hook.url}
                onChange={(e) => setHook({ ...hook, url: e.target.value.trim() })}
                aria-invalid={!!hookError}
                className="flex-1 font-mono text-[12.5px] aria-[invalid=true]:border-destructive"
              />
              <Button
                variant="outline"
                disabled={!hook.url || !!hookError}
                onClick={() => toast.success(t("Test event sent"), { description: `alert.opened · ${t("200 OK in {ms} ms", { ms: 312 })}` })}
              >
                <Send />
                {t("Test")}
              </Button>
            </div>
            {hookError && <p className="mt-1.5 text-[12px] text-destructive">{hookError}</p>}
          </FieldRow>
          <FieldRow label={t("Events")}>
            <div className="flex flex-col gap-2.5">
              {(
                [
                  ["alerts", "Alerts opened and resolved"],
                  ["status", "Container status changes"],
                  ["digest", "Daily summary at 08:00"],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="flex items-center gap-2.5 text-[13px] text-ink">
                  <Checkbox checked={hook[k]} onCheckedChange={(v) => setHook({ ...hook, [k]: v === true })} />
                  {t(label)}
                </label>
              ))}
            </div>
          </FieldRow>
        </Section>

        <Section title={t("Firmware")} description={t("Over-the-air updates for all modules.")}>
          <FieldRow label={t("Installed")} help={t("All modules are on the same version.")}>
            <p className="flex h-9 items-center gap-2 text-[13px] text-ink">
              <span className="font-mono">1.4.2</span>
              <span className="text-muted-foreground">· {t("released {date}", { date: formatDate(new Date(2026, 11, 2).getTime()) })}</span>
            </p>
          </FieldRow>
          <FieldRow label={t("Available")} help={t("Faster H₂S sensor warm-up and quicker Wi-Fi reconnects.")}>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-[13px] text-ink">1.5.0</span>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <ArrowUpCircle />
                    {t("Update all modules")}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t("Update {n} modules to {version}?", { n: s.devices.length, version: "1.5.0" })}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t("Modules restart one at a time and are offline for about 90 seconds each. Relays hold their current state during the update.")}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
                    <AlertDialogAction onClick={() => toast.success(t("Update scheduled"), { description: t("Modules will update one by one over the next few minutes.") })}>
                      {t("Start update")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </FieldRow>
          <FieldRow label={t("Automatic updates")} help={t("Install new versions during the maintenance window.")}>
            <div className="flex flex-wrap items-center gap-3">
              <Switch checked={ota.auto} onCheckedChange={(v) => setOta({ ...ota, auto: v })} aria-label={t("Automatic updates")} />
              <Select value={ota.window} onValueChange={(v) => setOta({ ...ota, window: v })} disabled={!ota.auto}>
                <SelectTrigger size="sm" aria-label={t("Maintenance window")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="02-04">02:00 – 04:00</SelectItem>
                  <SelectItem value="13-15">13:00 – 15:00</SelectItem>
                  <SelectItem value="22-24">22:00 – 00:00</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </FieldRow>
        </Section>
          </>
        ) : (
          <p className="px-1 text-[12.5px] text-muted-foreground">
            {t("Cloud, API and firmware settings are managed by your Onio administrator.")}
          </p>
        )}
      </div>
    </PageContainer>
  );
}

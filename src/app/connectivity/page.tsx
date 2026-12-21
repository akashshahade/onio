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
import { useKosha, useNow, type KoshaState } from "@/lib/store";
import { timeAgo } from "@/lib/utils";

export default function ConnectivityPage() {
  const s = useKosha();
  if (!s) return <PageSkeleton />;
  return <Connectivity s={s} />;
}

function Connectivity({ s }: { s: KoshaState }) {
  const now = useNow();
  const admin = s.role === "admin";
  const [wifi, setWifi] = useState({ ssid: "Onio-WH1", security: "wpa2", password: "onion-store-2026", lte: false });
  const [mqtt, setMqtt] = useState({ host: "mqtt.onio.in", port: "8883", tls: true, prefix: "lasalgaon-1", user: "wh-lasalgaon-1", password: "onio-mqtt-demo", qos: "1" });
  const [report, setReport] = useState({ interval: "5", offline: "5", buffer: true });
  const [hook, setHook] = useState({ url: "", alerts: true, status: true, digest: false });
  const [ota, setOta] = useState({ auto: true, window: "02-04" });
  const [apiKey, setApiKey] = useState("ksk_live_8d2f71c94be04a6b9c3f");
  const [testing, setTesting] = useState(false);

  const hookError = hook.url && !/^https:\/\/[^\s/$.?#].[^\s]*$/i.test(hook.url) ? "Webhook URLs must start with https://" : null;
  const portError = !/^\d{2,5}$/.test(mqtt.port) || Number(mqtt.port) > 65535 ? "Enter a port between 1 and 65535" : null;
  const perHour = Math.round(s.devices.length * (3600 / Number(report.interval)));

  function testConnection() {
    if (portError) return toast.error(portError);
    setTesting(true);
    setTimeout(() => {
      setTesting(false);
      toast.info("Demo only", { description: "No connection to an MQTT broker was tested." });
    }, 1100);
  }

  return (
    <PageContainer className="max-w-[1100px]">
      <PageHeader
        title="Connectivity"
        description={
          admin
            ? "How modules reach the cloud: local Wi-Fi, the MQTT broker, reporting rate, integrations and firmware."
            : "Wi-Fi your modules use and how well each one is connected."
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Dialog>
              <DialogTrigger asChild><Button variant="outline">Set up module Wi-Fi</Button></DialogTrigger>
              <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Connect an ESP32 module</DialogTitle>
                  <DialogDescription>The module scans Wi-Fi on its own setup page, not inside this app.</DialogDescription>
                </DialogHeader>
                <ol className="list-decimal space-y-3 pl-5 text-[13px] leading-relaxed">
                  <li>Flash the starter Onio firmware and turn on the ESP32.</li>
                  <li>On your phone, join <strong>Onio-Setup-XXXX</strong> using password <strong>onio1234</strong>.</li>
                  <li>Open <strong>http://192.168.4.1</strong>, select your 2.4 GHz Wi-Fi and enter its password.</li>
                  <li>Enter the server URL, device ID and device key when available, then save. Reconnect your phone to your usual Wi-Fi.</li>
                </ol>
                <p className="text-[12px] text-muted-foreground">For local testing only: the setup hotspot uses a shared password. USB setup in the app is not built yet.</p>
                <Button asChild variant="outline"><a href="http://192.168.4.1" target="_blank" rel="noreferrer">Open module setup page</a></Button>
              </DialogContent>
            </Dialog>
            <Button
              onClick={() => {
                if (hookError || portError) return toast.error("Fix the highlighted fields first.");
                toast.info("Demo only", { description: "These settings are not sent to modules or saved to a server." });
              }}
            >
              Save changes
            </Button>
          </div>
        }
      />

      <p className="mb-4 rounded-xl border bg-card px-4 py-3 text-[13px] text-muted-foreground">
        Demo settings and readings: broker connection, ping, and saving settings are not connected to real devices yet.
      </p>

      <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border shadow-xs lg:grid-cols-4">
        {[
          { k: "Cloud broker", v: "Connected", sub: `${mqtt.host} · ${mqtt.tls ? "TLS" : "No TLS"}`, dot: true },
          { k: "Modules online", v: `${s.devices.length}/${s.devices.length}`, sub: "Over Wi-Fi" },
          { k: "Messages / hour", v: perHour.toLocaleString("en-IN"), sub: `Every ${report.interval} s per module` },
          { k: "Round-trip", v: "184 ms", sub: "Median, last hour" },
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
        <Section title="Modules on the network" description="Live link quality for each module.">
          {s.devices.map((d) => {
            const q = signalQuality(d.network.rssi);
            return (
              <div key={d.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3.5 md:px-6">
                <div className="min-w-[180px] flex-1">
                  <p className="text-[13px] font-medium text-ink">{d.container.name}</p>
                  <p className="font-mono text-[11.5px] text-subtle">
                    {d.id}
                    {admin && ` · ${d.network.mac}`}
                  </p>
                </div>
                <span className="flex w-[150px] items-center gap-2 text-[12.5px] text-muted-foreground tabular">
                  <SignalBars rssi={d.network.rssi} />
                  {q.label} · {d.network.rssi} dBm
                </span>
                <span className="w-[110px] font-mono text-[12px] text-muted-foreground">{d.network.ip}</span>
                <span className="w-[90px] text-[12.5px] text-muted-foreground tabular">{now ? timeAgo(d.lastSeen, Math.max(now, d.lastSeen)) : ""}</span>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => toast.info("Demo only", { description: "No module was pinged." })}
                >
                  <Radio />
                  Ping
                </Button>
              </div>
            );
          })}
        </Section>

        <Section title="Wi-Fi" description="Network the modules join on site.">
          <FieldRow label="Network name (SSID)" htmlFor="ssid">
            <Input id="ssid" value={wifi.ssid} onChange={(e) => setWifi({ ...wifi, ssid: e.target.value })} className="max-w-sm" />
          </FieldRow>
          <FieldRow label="Security" htmlFor="sec">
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
          <FieldRow label="Password" htmlFor="wifi-pw" help="Sent to modules encrypted. Never shown in logs.">
            <SecretInput id="wifi-pw" value={wifi.password} onChange={(v) => setWifi({ ...wifi, password: v })} className="max-w-sm" />
          </FieldRow>
          <FieldRow label="Band" help="ESP32 modules connect on 2.4 GHz only. Keep that band enabled on your router.">
            <p className="flex h-9 items-center text-[13px] text-ink">2.4 GHz</p>
          </FieldRow>
          <FieldRow label="4G backup" help="Route data through an LTE modem when Wi-Fi drops.">
            <Switch checked={wifi.lte} onCheckedChange={(v) => setWifi({ ...wifi, lte: v })} aria-label="4G backup" />
          </FieldRow>
        </Section>

        {admin ? (
          <>
        <Section
          title="Cloud (MQTT)"
          description="Where modules publish readings."
          action={
            <Button variant="outline" size="sm" onClick={testConnection} disabled={testing}>
              {testing ? <Loader2 className="animate-spin" /> : <PlugZap />}
              {testing ? "Testing" : "Test connection"}
            </Button>
          }
        >
          <FieldRow label="Broker" htmlFor="host">
            <div className="flex max-w-md gap-2">
              <Input id="host" value={mqtt.host} onChange={(e) => setMqtt({ ...mqtt, host: e.target.value })} className="flex-1 font-mono text-[12.5px]" />
              <Input
                aria-label="Port"
                value={mqtt.port}
                onChange={(e) => setMqtt({ ...mqtt, port: e.target.value.replace(/\D/g, "") })}
                aria-invalid={!!portError}
                className="w-20 font-mono text-[12.5px] aria-[invalid=true]:border-destructive"
              />
            </div>
            {portError && <p className="mt-1.5 text-[12px] text-destructive">{portError}</p>}
          </FieldRow>
          <FieldRow label="TLS encryption" help="Required for internet brokers. Turn off only on a closed local network.">
            <Switch checked={mqtt.tls} onCheckedChange={(v) => setMqtt({ ...mqtt, tls: v })} aria-label="TLS encryption" />
            {!mqtt.tls && <p className="mt-2 text-[12px] text-warning">Readings and credentials will travel unencrypted.</p>}
          </FieldRow>
          <FieldRow label="Topic" help="Each module publishes here. Use it to subscribe from your own systems.">
            <div className="max-w-md">
              <CopyField label="Topic" value={`onio/${mqtt.prefix}/+/telemetry`} />
            </div>
          </FieldRow>
          <FieldRow label="Username" htmlFor="mq-user">
            <Input id="mq-user" value={mqtt.user} onChange={(e) => setMqtt({ ...mqtt, user: e.target.value })} className="max-w-sm font-mono text-[12.5px]" autoComplete="off" />
          </FieldRow>
          <FieldRow label="Password" htmlFor="mq-pw">
            <SecretInput id="mq-pw" value={mqtt.password} onChange={(v) => setMqtt({ ...mqtt, password: v })} className="max-w-sm" />
          </FieldRow>
          <FieldRow label="Delivery" help="At least once (QoS 1) is recommended so no reading is lost.">
            <Select value={mqtt.qos} onValueChange={(v) => setMqtt({ ...mqtt, qos: v })}>
              <SelectTrigger className="w-full max-w-sm" aria-label="Delivery">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">At most once · QoS 0</SelectItem>
                <SelectItem value="1">At least once · QoS 1</SelectItem>
              </SelectContent>
            </Select>
          </FieldRow>
        </Section>

        <Section title="Reporting" description="How often modules send data.">
          <FieldRow label="Send readings every" help="Faster updates use more data. 30 s is plenty for storage.">
            <Select value={report.interval} onValueChange={(v) => setReport({ ...report, interval: v })}>
              <SelectTrigger className="w-full max-w-sm" aria-label="Interval">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5 seconds · live demo</SelectItem>
                <SelectItem value="30">30 seconds</SelectItem>
                <SelectItem value="60">1 minute</SelectItem>
                <SelectItem value="300">5 minutes</SelectItem>
              </SelectContent>
            </Select>
          </FieldRow>
          <FieldRow label="Mark offline after" help="A module is flagged if nothing arrives for this long.">
            <Select value={report.offline} onValueChange={(v) => setReport({ ...report, offline: v })}>
              <SelectTrigger className="w-full max-w-sm" aria-label="Offline after">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2">2 minutes</SelectItem>
                <SelectItem value="5">5 minutes</SelectItem>
                <SelectItem value="10">10 minutes</SelectItem>
              </SelectContent>
            </Select>
          </FieldRow>
          <FieldRow label="Store when offline" help="Keeps up to 72 h of readings on the module and uploads them when the connection returns.">
            <Switch checked={report.buffer} onCheckedChange={(v) => setReport({ ...report, buffer: v })} aria-label="Store when offline" />
          </FieldRow>
        </Section>

        <Section title="API and webhooks" description="Connect Onio to your ERP, WhatsApp bot or spreadsheet.">
          <FieldRow label="API key" help="Read-only access to readings and alerts. Treat it like a password.">
            <div className="flex max-w-md gap-2">
              <div className="min-w-0 flex-1">
                <CopyField label="API key" value={apiKey} display={`${apiKey.slice(0, 9)}••••••••••••${apiKey.slice(-4)}`} />
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="icon" aria-label="Regenerate API key">
                    <RefreshCw />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Regenerate API key?</AlertDialogTitle>
                    <AlertDialogDescription>The current key stops working immediately. Anything using it will need the new key.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      variant="ink"
                      onClick={() => {
                        const bytes = crypto.getRandomValues(new Uint8Array(10));
                        setApiKey(`ksk_live_${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`);
                        toast.success("New API key created");
                      }}
                    >
                      Regenerate
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </FieldRow>
          <FieldRow label="Webhook URL" htmlFor="hook" help="We POST a signed JSON event to this address.">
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
                onClick={() => toast.success("Test event sent", { description: "alert.opened · 200 OK in 312 ms" })}
              >
                <Send />
                Test
              </Button>
            </div>
            {hookError && <p className="mt-1.5 text-[12px] text-destructive">{hookError}</p>}
          </FieldRow>
          <FieldRow label="Events">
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
                  {label}
                </label>
              ))}
            </div>
          </FieldRow>
        </Section>

        <Section title="Firmware" description="Over-the-air updates for all modules.">
          <FieldRow label="Installed" help="All modules are on the same version.">
            <p className="flex h-9 items-center gap-2 text-[13px] text-ink">
              <span className="font-mono">1.4.2</span>
              <span className="text-muted-foreground">· released 2 Dec 2026</span>
            </p>
          </FieldRow>
          <FieldRow label="Available" help="Faster H₂S sensor warm-up and quicker Wi-Fi reconnects.">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-[13px] text-ink">1.5.0</span>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <ArrowUpCircle />
                    Update all modules
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Update {s.devices.length} modules to 1.5.0?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Modules restart one at a time and are offline for about 90 seconds each. Relays hold their current state during the update.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => toast.success("Update scheduled", { description: "Modules will update one by one over the next few minutes." })}>
                      Start update
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </FieldRow>
          <FieldRow label="Automatic updates" help="Install new versions during the maintenance window.">
            <div className="flex flex-wrap items-center gap-3">
              <Switch checked={ota.auto} onCheckedChange={(v) => setOta({ ...ota, auto: v })} aria-label="Automatic updates" />
              <Select value={ota.window} onValueChange={(v) => setOta({ ...ota, window: v })} disabled={!ota.auto}>
                <SelectTrigger size="sm" aria-label="Maintenance window">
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
            Cloud, API and firmware settings are managed by your Onio administrator.
          </p>
        )}
      </div>
    </PageContainer>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { Boxes, Cpu, MapPin, MoreHorizontal, PanelRightOpen, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { AddDeviceDialog } from "@/components/kosha/add-device-dialog";
import { SignalBars } from "@/components/kosha/signal-bars";
import { StatusPill } from "@/components/kosha/status";
import { PageContainer, PageHeader, PageSkeleton } from "@/components/shell/page";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ACTUATORS, HARDWARE, METRICS, metricGroups } from "@/lib/catalog";
import { actions, bayLabel, healthOf, useKosha, useNow, useT } from "@/lib/store";
import type { Device } from "@/lib/types";
import { timeAgo } from "@/lib/utils";

export default function DevicesPage() {
  const s = useKosha();
  const t = useT();
  const now = useNow();
  const [removing, setRemoving] = useState<Device | null>(null);

  if (!s) return <PageSkeleton />;

  return (
    <PageContainer>
      <PageHeader
        title={t("nav.devices")}
        description={t("Every Onio module in this warehouse. Modules describe their own sensors and relays, so new hardware shows up without setup.")}
        actions={
          <AddDeviceDialog>
            <Button>
              <Plus />
              {t("common.addDevice")}
            </Button>
          </AddDeviceDialog>
        }
      />

      <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>{t("Module")}</TableHead>
                <TableHead>{t("Container")}</TableHead>
                <TableHead>{t("Status")}</TableHead>
                <TableHead>{t("Sensors")}</TableHead>
                <TableHead>{t("Relays")}</TableHead>
                <TableHead>{t("Signal")}</TableHead>
                <TableHead>{t("Last seen")}</TableHead>
                <TableHead className="w-10">
                  <span className="sr-only">{t("Actions")}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {s.devices.map((d) => (
                <TableRow key={d.id} className="cursor-pointer" onClick={() => actions.select(d.id)}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        <Cpu className="size-4" strokeWidth={1.8} />
                      </span>
                      <div>
                        <p className="font-mono text-[12.5px] font-medium text-ink">{d.id}</p>
                        <p className="text-[12px] text-muted-foreground">
                          {t(d.model)}
                          {s.role === "admin" && ` · ${t("fw {v}", { v: d.firmware })}`}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <p className="text-[13px] font-medium text-ink">{t(d.container.name)}</p>
                    <p className="text-[12px] text-muted-foreground">{t(bayLabel(s.halls, d.bay))}</p>
                  </TableCell>
                  <TableCell>
                    <StatusPill status={healthOf(s, d).status} size="sm" />
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {metricGroups(d.channels)
                        .filter((g) => g.kind !== "humidity")
                        .map((g) => {
                          const M = METRICS[g.kind];
                          return (
                            <span key={g.kind} className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11.5px] text-ink">
                              <M.icon className="size-3 text-muted-foreground" />
                              {g.channels.length > 1 ? `${g.channels.length}× ` : ""}
                              {HARDWARE[g.kind]}
                            </span>
                          );
                        })}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {d.actuators.map((a) => {
                        const A = ACTUATORS[a.kind];
                        return (
                          <span
                            key={a.id}
                            title={t("Relay {n} · {label} · {state}", { n: a.relay, label: t(A.label), state: t(a.on ? "on" : "off") })}
                            className={a.on ? "flex size-6 items-center justify-center rounded-md bg-primary-soft text-primary-strong" : "flex size-6 items-center justify-center rounded-md bg-muted text-subtle"}
                          >
                            <A.icon className="size-3.5" strokeWidth={1.9} />
                          </span>
                        );
                      })}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="flex items-center gap-2 text-[12.5px] text-muted-foreground tabular">
                      <SignalBars rssi={d.network.rssi} />
                      {d.network.rssi} dBm
                    </span>
                  </TableCell>
                  <TableCell className="text-[12.5px] text-muted-foreground tabular">{now ? timeAgo(d.lastSeen, Math.max(now, d.lastSeen)) : ""}</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-xs" aria-label={t("Actions for {id}", { id: d.id })}>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => actions.select(d.id)}>
                          <PanelRightOpen />
                          {t("Open details")}
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href="/warehouse">
                            <MapPin />
                            {t("Move on map")}
                          </Link>
                        </DropdownMenuItem>
                        {s.role === "admin" && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onSelect={() => setRemoving(d)}>
                              <Trash2 />
                              {t("Remove module")}
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {s.devices.length === 0 && (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <Boxes className="size-6 text-subtle" />
            <p className="mt-3 text-[14px] font-medium text-ink">{t("No modules yet")}</p>
            <p className="mt-1 text-[13px] text-muted-foreground">{t("Pair your first module to start monitoring a container.")}</p>
          </div>
        )}
      </div>

      <section className="mt-6 grid gap-4 md:grid-cols-3">
        {[
          { n: "01", title: "Power on", body: "Mount the module on the container lid and plug in the 12 V adapter. The status LED blinks green." },
          { n: "02", title: "Insert probes", body: "Push the core probe about 60 cm into the centre of the pile. Clip the top probe 10 cm below the surface." },
          { n: "03", title: "Pair and place", body: "Enter the module ID and pairing code here, then drag its card onto the right bay on the warehouse map." },
        ].map((x) => (
          <div key={x.n} className="rounded-2xl border bg-card p-5 shadow-xs">
            <p className="font-mono text-[11px] text-subtle">{x.n}</p>
            <p className="mt-2 text-[14px] font-semibold text-ink">{t(x.title)}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{t(x.body)}</p>
          </div>
        ))}
      </section>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Remove {id}?", { id: removing?.id ?? "" })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("{name} will stop being monitored and its relays will return to their local default (off). History is kept for 90 days.", {
                name: removing ? t(removing.container.name) : "",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (!removing) return;
                actions.removeDevice(removing.id);
                toast.success(t("{id} removed", { id: removing.id }));
              }}
            >
              {t("Remove module")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}

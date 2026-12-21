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
        title="Devices"
        description="Every Onio module in this warehouse. Modules describe their own sensors and relays, so new hardware shows up without setup."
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
                <TableHead>Module</TableHead>
                <TableHead>Container</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Sensors</TableHead>
                <TableHead>Relays</TableHead>
                <TableHead>Signal</TableHead>
                <TableHead>Last seen</TableHead>
                <TableHead className="w-10">
                  <span className="sr-only">Actions</span>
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
                          {d.model}
                          {s.role === "admin" && ` · fw ${d.firmware}`}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <p className="text-[13px] font-medium text-ink">{d.container.name}</p>
                    <p className="text-[12px] text-muted-foreground">{bayLabel(s.halls, d.bay)}</p>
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
                            title={`Relay ${a.relay} · ${A.label} · ${a.on ? "on" : "off"}`}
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
                        <Button variant="ghost" size="icon-xs" aria-label={`Actions for ${d.id}`}>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => actions.select(d.id)}>
                          <PanelRightOpen />
                          Open details
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href="/warehouse">
                            <MapPin />
                            Move on map
                          </Link>
                        </DropdownMenuItem>
                        {s.role === "admin" && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onSelect={() => setRemoving(d)}>
                              <Trash2 />
                              Remove module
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
            <p className="mt-3 text-[14px] font-medium text-ink">No modules yet</p>
            <p className="mt-1 text-[13px] text-muted-foreground">Pair your first module to start monitoring a container.</p>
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
            <p className="mt-2 text-[14px] font-semibold text-ink">{x.title}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{x.body}</p>
          </div>
        ))}
      </section>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.id}?</AlertDialogTitle>
            <AlertDialogDescription>
              {removing?.container.name} will stop being monitored and its relays will return to their local default (off). History is kept for 90 days.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (!removing) return;
                actions.removeDevice(removing.id);
                toast.success(`${removing.id} removed`);
              }}
            >
              Remove module
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Bell,
  Check,
  ChevronsUpDown,
  Cpu,
  Languages,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Menu,
  Plus,
  Settings,
  UserRound,
  Warehouse,
  Wifi,
  Workflow,
  type LucideIcon,
} from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { DeviceSheet } from "@/components/kosha/device-sheet";
import { SeverityIcon } from "@/components/kosha/status";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { LANGS, type TKey } from "@/lib/i18n";
import { WAREHOUSE } from "@/lib/seed";
import { USERS, actions, healthOf, useKosha, useNow, useT, type KoshaState, type Role } from "@/lib/store";
import { cn, timeAgo } from "@/lib/utils";

const NAV: { group: TKey; items: { href: string; key: TKey; icon: LucideIcon }[] }[] = [
  {
    group: "nav.monitor",
    items: [
      { href: "/", key: "nav.overview", icon: LayoutGrid },
      { href: "/warehouse", key: "nav.warehouse", icon: Warehouse },
      { href: "/alerts", key: "nav.alerts", icon: Bell },
    ],
  },
  {
    group: "nav.manage",
    items: [
      { href: "/devices", key: "nav.devices", icon: Cpu },
      { href: "/automation", key: "nav.automation", icon: Workflow },
    ],
  },
  {
    group: "nav.system",
    items: [
      { href: "/connectivity", key: "nav.connectivity", icon: Wifi },
      { href: "/settings", key: "nav.settings", icon: Settings },
      { href: "/support", key: "nav.support", icon: LifeBuoy },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const t = useT();
  const current = NAV.flatMap((g) => g.items).find((i) => (i.href === "/" ? pathname === "/" : pathname.startsWith(i.href)));

  return (
    <div className="flex min-h-dvh bg-canvas">
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 border-r bg-background lg:flex">
        <SidebarBody />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[280px] p-0 sm:max-w-[280px]">
          <SheetTitle className="sr-only">{t("Navigation")}</SheetTitle>
          <SidebarBody onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/90 px-3 backdrop-blur-md md:px-6">
          <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label={t("Open navigation")} onClick={() => setMobileOpen(true)}>
            <Menu />
          </Button>
          <nav aria-label={t("Breadcrumb")} className="flex min-w-0 items-center gap-2 text-[13px]">
            <span className="hidden truncate text-muted-foreground sm:inline">{t(WAREHOUSE.name)}</span>
            <span className="hidden text-subtle sm:inline">/</span>
            <span className="truncate font-medium text-ink">{current ? t(current.key) : ""}</span>
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <LiveIndicator />
            <LanguageMenu />
            <Notifications />
          </div>
        </header>
        <main className="min-w-0 flex-1">{children}</main>
      </div>

      <DeviceSheet />
    </div>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const s = useKosha();
  const t = useT();
  const openAlerts = s?.alerts.filter((a) => a.state === "open").length ?? 0;
  const role: Role = s?.role ?? "admin";
  const user = USERS[role];

  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex h-14 items-center px-5">
        <Link href="/" onClick={onNavigate} aria-label={t("Onio home")}>
          <Logo tagline />
        </Link>
      </div>

      <div className="px-3 pb-2">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-colors hover:bg-muted/60 data-[state=open]:bg-muted/60">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-strong">
              <Warehouse className="size-4" strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-ink">{t(WAREHOUSE.name)}</span>
              <span className="block truncate text-[11.5px] text-muted-foreground">{t(WAREHOUSE.location)}</span>
            </span>
            <ChevronsUpDown className="size-3.5 shrink-0 text-subtle" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-[224px]">
            <DropdownMenuLabel>{t("Warehouses")}</DropdownMenuLabel>
            <DropdownMenuItem>
              <Warehouse />
              <span className="flex-1 truncate">{t(WAREHOUSE.name)}</span>
              <Check className="text-primary-strong" />
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled>
              <Plus />
              {t("Add warehouse")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-2" aria-label={t("Main")}>
        {NAV.map((g) => (
          <div key={g.group} className="mb-4">
            <p className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-subtle">{t(g.group)}</p>
            <ul className="space-y-0.5">
              {g.items.map((item) => {
                const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-8 items-center gap-2.5 rounded-lg px-2 text-[13.5px] font-medium transition-colors",
                        active ? "bg-muted text-ink" : "text-[#525252] hover:bg-muted/70 hover:text-ink",
                      )}
                    >
                      <Icon className={cn("size-[17px]", active ? "text-primary-strong" : "text-[#8f8f8f]")} strokeWidth={1.75} />
                      <span className="flex-1">{t(item.key)}</span>
                      {item.href === "/alerts" && openAlerts > 0 && (
                        <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-warning-soft px-1.5 text-[11px] font-semibold text-warning tabular">
                          {openAlerts}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-3 border-t p-3">
        {s && <FleetStatus s={s} />}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-muted data-[state=open]:bg-muted">
            <span className="flex size-8 items-center justify-center rounded-full bg-ink text-[12px] font-semibold text-white">{user.initials}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-ink">{t(user.name)}</span>
              <span className="block truncate text-[11.5px] text-muted-foreground">{t(user.title)}</span>
            </span>
            <ChevronsUpDown className="size-3.5 text-subtle" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-[240px]">
            <DropdownMenuLabel className="normal-case tracking-normal">
              <span className="block text-[13px] font-medium text-ink">{t(user.name)}</span>
              <span className="block text-[12px] font-normal text-muted-foreground">{user.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>{t("Demo: view as")}</DropdownMenuLabel>
            {(Object.keys(USERS) as Role[]).map((r) => (
              <DropdownMenuItem key={r} onSelect={() => actions.setRole(r)}>
                <span className="flex-1">{t(r === "admin" ? "Admin (developer)" : "Operator (customer)")}</span>
                {role === r && <Check className="text-primary-strong" />}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/settings#team" onClick={onNavigate}>
                <UserRound />
                {t("Profile and team")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/support" onClick={onNavigate}>
                <LifeBuoy />
                {t("Help and support")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive">
              <LogOut />
              {t("Log out")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

function FleetStatus({ s }: { s: KoshaState }) {
  const t = useT();
  const online = s.devices.filter((d) => healthOf(s, d).status !== "offline").length;
  const all = online === s.devices.length;
  return (
    <Link href="/connectivity" className="block rounded-xl bg-muted/70 px-3 py-2.5 transition-colors hover:bg-muted">
      <span className="flex items-center gap-2 text-[12.5px] font-medium text-ink">
        <span className={cn("size-1.5 rounded-full", all ? "bg-success" : "bg-warning")} />
        {all ? t("All modules online") : t("{n} module offline", { n: s.devices.length - online })}
      </span>
      <span className="mt-0.5 block text-[11.5px] text-muted-foreground tabular">
        {t("{online}/{total} reporting · MQTT connected", { online, total: s.devices.length })}
      </span>
    </Link>
  );
}

function LiveIndicator() {
  const s = useKosha();
  const now = useNow();
  const t = useT();
  if (!s) return null;
  const ago = now ? timeAgo(s.now, Math.max(now, s.now)) : "";
  return (
    <div className="mr-1 hidden h-8 items-center gap-2 rounded-full border bg-background px-3 text-[12px] sm:flex" role="status" aria-live="off">
      <span className="relative flex size-1.5">
        <span className="absolute inset-0 rounded-full bg-success animate-[live-ping_2s_ease-out_infinite]" />
        <span className="relative size-1.5 rounded-full bg-success" />
      </span>
      <span className="font-medium text-ink">{t("live")}</span>
      <span className="text-muted-foreground tabular">· {ago}</span>
    </div>
  );
}

function LanguageMenu() {
  const s = useKosha();
  const t = useT();
  const lang = s?.lang ?? "en";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5 px-2.5 text-muted-foreground" aria-label={t("Change language")}>
          <Languages />
          <span className="hidden text-[12.5px] md:inline">{LANGS.find((l) => l.id === lang)?.native}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t("Language")}</DropdownMenuLabel>
        {LANGS.map((l) => (
          <DropdownMenuItem key={l.id} onSelect={() => actions.setLang(l.id)}>
            <span className="flex-1">{l.native}</span>
            <span className="text-[12px] text-subtle">{l.label}</span>
            {l.id === lang && <Check className="text-primary-strong" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Notifications() {
  const s = useKosha();
  const now = useNow();
  const t = useT();
  const [open, setOpen] = useState(false);
  if (!s) return null;
  const unread = s.alerts.filter((a) => !a.read).length;
  const recent = s.alerts.slice(0, 6);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="relative" aria-label={t("Notifications, {n} unread", { n: unread })}>
          <Bell className="text-muted-foreground" />
          {unread > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full border-2 border-background bg-primary" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-[13.5px] font-semibold text-ink">{t("Notifications")}</p>
          <button
            type="button"
            className="text-[12.5px] font-medium text-primary-strong hover:underline disabled:text-subtle disabled:no-underline"
            onClick={actions.markAllRead}
            disabled={!unread}
          >
            {t("Mark all as read")}
          </button>
        </div>
        <ul className="max-h-[380px] overflow-y-auto py-1">
          {recent.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  actions.select(a.deviceId);
                }}
                className="flex w-full gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/60"
              >
                <SeverityIcon severity={a.severity} className="size-7" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[13px] font-medium text-ink">{t(a.title)}</span>
                    {!a.read && <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-label={t("Unread")} />}
                  </span>
                  <span className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-muted-foreground">{t(a.detail)}</span>
                  <span className="mt-1 block text-[11.5px] text-subtle">{timeAgo(a.ts, Math.max(now, s.now))}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="border-t p-1.5">
          <Button asChild variant="ghost" size="sm" className="w-full">
            <Link href="/alerts" onClick={() => setOpen(false)}>
              {t("View all alerts")}
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

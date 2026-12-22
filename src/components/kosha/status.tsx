"use client";

import { AlertTriangle, CircleCheck, CloudOff, Info, OctagonAlert, type LucideIcon } from "lucide-react";

import { useT } from "@/lib/store";
import type { Severity, Status } from "@/lib/types";
import { cn } from "@/lib/utils";

export const STATUS_TONE: Record<Status, { text: string; bg: string; dot: string; border: string; icon: LucideIcon; hex: string }> = {
  healthy: { text: "text-success", bg: "bg-success-soft", dot: "bg-success", border: "border-success/25", icon: CircleCheck, hex: "#15924F" },
  watch: { text: "text-warning", bg: "bg-warning-soft", dot: "bg-warning", border: "border-warning/30", icon: AlertTriangle, hex: "#B86E00" },
  critical: { text: "text-destructive", bg: "bg-destructive-soft", dot: "bg-destructive", border: "border-destructive/30", icon: OctagonAlert, hex: "#D92D20" },
  offline: { text: "text-offline", bg: "bg-offline-soft", dot: "bg-offline", border: "border-border", icon: CloudOff, hex: "#8F8F8F" },
};

export const SEVERITY_TONE: Record<Severity, { text: string; bg: string; icon: LucideIcon; label: string }> = {
  critical: { text: "text-destructive", bg: "bg-destructive-soft", icon: OctagonAlert, label: "Critical" },
  warning: { text: "text-warning", bg: "bg-warning-soft", icon: AlertTriangle, label: "Warning" },
  info: { text: "text-muted-foreground", bg: "bg-muted", icon: Info, label: "Info" },
};

export function StatusPill({ status, className, size = "md" }: { status: Status; className?: string; size?: "sm" | "md" }) {
  const t = useT();
  const tone = STATUS_TONE[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full font-medium",
        tone.bg,
        tone.text,
        size === "md" ? "h-6 px-2.5 text-[12px]" : "h-5 px-2 text-[11px]",
        className,
      )}
    >
      <span className={cn("relative flex size-1.5 rounded-full", tone.dot)}>
        {status !== "healthy" && status !== "offline" && (
          <span className={cn("absolute inset-0 rounded-full animate-[live-ping_2s_ease-out_infinite]", tone.dot)} />
        )}
      </span>
      {t(`status.${status}`)}
    </span>
  );
}

export function SeverityIcon({ severity, className }: { severity: Severity; className?: string }) {
  const t = useT();
  const tone = SEVERITY_TONE[severity];
  const Icon = tone.icon;
  return (
    <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", tone.bg, tone.text, className)} aria-label={t(tone.label)}>
      <Icon className="size-4" strokeWidth={1.9} />
    </span>
  );
}

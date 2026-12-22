import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import { intlLocale, tr } from "./i18n";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function timeAgo(ts: number, now: number) {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 60) return tr("{n}s ago", { n: s });
  const m = Math.round(s / 60);
  if (m < 60) return tr("{n}m ago", { n: m });
  const h = Math.round(m / 60);
  if (h < 24) return tr("{n}h ago", { n: h });
  return tr("{n}d ago", { n: Math.round(h / 24) });
}

export function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString(intlLocale(), { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function formatDateTime(ts: number) {
  return new Date(ts).toLocaleString(intlLocale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
}

export function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString(intlLocale(), { day: "numeric", month: "short", year: "numeric" });
}

export function formatDuration(min: number) {
  if (min < 60) return tr("{n} min", { n: Math.round(min) });
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m ? tr("{h} h {m} min", { h, m }) : tr("{h} h", { h });
}

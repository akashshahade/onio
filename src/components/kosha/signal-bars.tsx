import { cn } from "@/lib/utils";
import { signalQuality } from "@/lib/catalog";

export function SignalBars({ rssi, className }: { rssi: number; className?: string }) {
  const { bars, label } = signalQuality(rssi);
  return (
    <span className={cn("inline-flex items-end gap-[2px]", className)} role="img" aria-label={`Signal ${label}`}>
      {[1, 2, 3, 4].map((b) => (
        <span
          key={b}
          className={cn("w-[3px] rounded-[1px]", b <= bars ? (bars <= 1 ? "bg-warning" : "bg-ink") : "bg-[#e5e5e5]")}
          style={{ height: 3 + b * 2.5 }}
        />
      ))}
    </span>
  );
}

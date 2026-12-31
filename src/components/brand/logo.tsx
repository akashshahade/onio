import { cn } from "@/lib/utils";

export const BRAND = "Onio";
export const TAGLINE = "Smarter Crop Care";

export function LogoMark({ className, size = 28, light = false }: { className?: string; size?: number; light?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", light ? "text-[#f4fbf7]" : "text-[#141414]", className)}
    >
      <rect x="3.1" y="3.1" width="25.8" height="25.8" rx="8.2" stroke="currentColor" strokeWidth="2.15" />
      <rect x="9.15" y="9.15" width="13.7" height="13.7" rx="4.35" stroke="currentColor" strokeWidth="1.7" />
      <rect x="13.35" y="13.35" width="5.3" height="5.3" rx="1.35" fill="#3ECF8E" />
    </svg>
  );
}

export function Logo({
  className,
  size = "md",
  tagline,
  light = false,
}: {
  className?: string;
  size?: "sm" | "md";
  tagline?: boolean;
  light?: boolean;
}) {
  const mark = size === "sm" ? 22 : 26;
  return (
    <span className={cn("inline-flex items-center gap-2", light ? "text-[#f4fbf7]" : "text-ink", className)}>
      <LogoMark size={mark} light={light} />
      <span className="flex flex-col leading-none">
        <span className={cn("font-semibold tracking-[-0.05em]", size === "sm" ? "text-[15px]" : "text-[17px] md:text-[18px]")}>onio</span>
        {tagline && (
          <span className={cn("mt-1 text-[10.5px] font-medium tracking-[-0.005em]", light ? "text-[#f4fbf7]/70" : "text-muted-foreground")}>
            {TAGLINE}
          </span>
        )}
      </span>
    </span>
  );
}

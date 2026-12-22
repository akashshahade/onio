import { cn } from "@/lib/utils";

export const BRAND = "Onio";
export const TAGLINE = "Smarter Crop Care";

export function LogoMark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className={cn("shrink-0", className)}>
      <rect x=".5" y=".5" width="31" height="31" rx="7.5" fill="#FFFFFF" stroke="#E4E4E7" />
      <path
        d="M16 5.5C17.6 9 24.5 11 24.5 17a8.5 8.5 0 0 1-17 0C7.5 11 14.4 9 16 5.5Z"
        stroke="#1FAE72"
        strokeOpacity=".55"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="20" r="5.5" stroke="#15924F" strokeOpacity=".9" strokeWidth="1.75" />
      <circle cx="16" cy="23.25" r="2.25" fill="#15924F" />
    </svg>
  );
}

export function Logo({ className, size = "md", tagline }: { className?: string; size?: "sm" | "md"; tagline?: boolean }) {
  const mark = size === "sm" ? 24 : 28;
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark size={mark} />
      <span className="flex flex-col leading-none">
        <span className={cn("font-semibold tracking-[-0.03em] text-ink", size === "sm" ? "text-[15px]" : "text-[17px]")}>onio</span>
        {tagline && <span className="mt-1 text-[10.5px] font-medium tracking-[-0.005em] text-muted-foreground">{TAGLINE}</span>}
      </span>
    </span>
  );
}

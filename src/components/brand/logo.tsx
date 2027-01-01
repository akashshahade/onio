import { cn } from "@/lib/utils";

export const BRAND = "Onio";
export const TAGLINE = "Smarter Crop Care";

/** Traced from the supplied logo file. Both paths share one coordinate space. */
const MARK =
  "M235.8 347.8C256.7 325.7 270.1 305.7 274.1 276.3C275.5 265.3 274.8 238.5 275.2 225.2C275.8 225.8 276.7 226.0 277.3 226.6C278.9 227.8 282.7 231.6 284.4 233.2C293.6 241.6 304.7 249.9 311.4 260.2C330.5 289.5 311.5 325.1 276.2 332.4C267.3 334.3 262.2 333.4 254.6 340.7C251.0 344.1 249.9 346.8 249.1 347.8C260.7 348.1 273.2 349.1 284.4 346.8C315.9 340.5 341.2 316.6 340.3 282.2C339.3 241.7 303.8 232.4 282.2 211.3C273.9 203.2 268.4 194.2 263.6 184.9C262.5 187.0 258.8 193.0 257.6 194.7C256.8 195.6 255.7 196.2 255.1 197.2C252.4 193.2 249.3 188.8 246.8 184.9C238.4 199.3 233.3 207.4 218.8 218.6C207.9 227.0 192.3 235.8 183.2 246.3C166.0 266.0 164.5 296.3 179.2 317.6C193.2 337.8 212.7 345.9 235.8 347.8ZM254.7 207.4C254.7 239.2 258.9 273.6 246.4 300.3C242.9 307.8 237.5 317.1 231.7 323.6C230.9 324.4 227.0 328.9 226.4 329.3C226.0 329.6 224.6 330.0 224.6 330.1C216.8 326.6 212.0 325.0 205.1 318.3C189.4 303.2 185.1 277.7 197.8 259.9C211.4 240.9 234.7 237.4 254.7 207.4Z";
const WORD =
  "M517 283.4C517 315.4 489.3 341.5 455.5 341.5C421.7 341.5 394 315.4 394 283.4C394 251.4 421.7 225.3 455.5 225.3C489.3 225.3 517 251.4 517 283.4ZM491.4 283.4C491.4 304.5 476.3 319.7 455.5 319.7C434.7 319.7 419.6 304.5 419.6 283.4C419.6 262.3 434.7 247.1 455.5 247.1C476.3 247.1 491.4 262.3 491.4 283.4ZM530.4 335.5V273.9C530.4 243.9 552.5 223.9 585.6 223.9S640.9 243.9 640.9 273.9V335.5H614.5V271.6C614.5 258.4 601.3 247.6 585.2 247.6S555.9 258.4 555.9 271.6V335.5ZM661.1 231.8H688.2V335.5H661.1ZM689.8 207.4C689.8 215.6 683 222.3 674.7 222.3C666.4 222.3 659.6 215.6 659.6 207.4C659.6 199.2 666.4 192.5 674.7 192.5C683 192.5 689.8 199.2 689.8 207.4ZM825.8 283.4C825.8 315.4 798.1 341.5 764.3 341.5C730.5 341.5 702.8 315.4 702.8 283.4C702.8 251.4 730.5 225.3 764.3 225.3C798.1 225.3 825.8 251.4 825.8 283.4ZM800.2 283.4C800.2 304.5 785.1 319.7 764.3 319.7C743.5 319.7 728.4 304.5 728.4 283.4C728.4 262.3 743.5 247.1 764.3 247.1C785.1 247.1 800.2 262.3 800.2 283.4Z";

const INK = {
  dark: { mark: "#105431", word: "#131213" },
  light: { mark: "#3ecf8e", word: "#ffffff" },
} as const;

/** The green onion on its own. */
export function LogoMark({ className, size = 28, light = false }: { className?: string; size?: number; light?: boolean }) {
  return (
    <svg viewBox="162.7 174.5 184 184" width={size} height={size} fillRule="evenodd" aria-hidden="true" className={cn("shrink-0", className)}>
      <path d={MARK} fill={INK[light ? "light" : "dark"].mark} />
    </svg>
  );
}

/** The lettering on its own, in the current text colour. `crop` keeps that share of the height, measured from the top. */
export function OnioWordmark({ className, crop = 1 }: { className?: string; crop?: number }) {
  return (
    <svg viewBox={`394 192.5 431.8 ${149 * crop}`} fill="currentColor" fillRule="evenodd" aria-hidden="true" className={cn("block", className)}>
      <path d={WORD} />
    </svg>
  );
}

/** Onion and lettering together, as supplied. */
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
  const ink = INK[light ? "light" : "dark"];
  return (
    <span className={cn("inline-flex flex-col leading-none", className)}>
      <svg
        viewBox="169 184.9 657 163.1"
        fillRule="evenodd"
        role="img"
        aria-label={BRAND}
        className={cn("block w-auto self-start", size === "sm" ? "h-[22px]" : "h-[26px]")}
      >
        <path d={MARK} fill={ink.mark} />
        <path d={WORD} fill={ink.word} />
      </svg>
      {tagline && (
        <span className={cn("mt-1.5 text-[10.5px] font-medium tracking-[-0.005em]", light ? "text-white/70" : "text-muted-foreground")}>{TAGLINE}</span>
      )}
    </span>
  );
}

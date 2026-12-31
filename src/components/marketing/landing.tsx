"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, Bell, Download, Flag, Users, Wifi } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { FAQS } from "@/content/faq";
import { accountFromUser } from "@/lib/account";
import { CONTACT_EMAIL } from "@/lib/site";
import { useT } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";

const STATS = [
  { value: "4", label: "Live readings" },
  { value: "2", label: "Probe depths" },
  { value: "24h", label: "Night watch" },
  { value: "1", label: "Store screen" },
] as const;

const HOW = [
  {
    n: "01",
    title: "Place the module",
    body: "Set the module beside the stack and pair it to the warehouse.",
    image: "/landing/how-place-v6.jpg",
  },
  {
    n: "02",
    title: "Watch the store",
    body: "Each container stays on one live card, with the overnight history beside the readings.",
    image: "/landing/how-watch-v3.jpg",
  },
  {
    n: "03",
    title: "Open the right stack",
    body: "The flagged container is the one the team walks to first.",
    image: "/landing/how-act-v3.jpg",
  },
] as const;

const CONDITION_BARS = [
  "#e24b3b",
  "#e86a32",
  "#ef8a2c",
  "#f0a43a",
  "#e8b84a",
  "#d4c45a",
  "#b8c85a",
  "#8fbf52",
  "#5eae4a",
  "#2f9a45",
  "#24b47e",
  "#118452",
] as const;

const QUALITY_BARS = Array.from({ length: 42 }, (_, i) => {
  const t = i / 41;
  if (t < 0.28) return "#e24b3b";
  if (t < 0.48) return "#ef8a2c";
  if (t < 0.68) return "#e0c14a";
  if (t < 0.84) return "#3ecf8e";
  return "#118452";
});

const CONTAINERS = [
  { id: "A1", state: "Stable" },
  { id: "A2", state: "Stable" },
  { id: "A3", state: "Watch" },
  { id: "B1", state: "Stable" },
  { id: "B2", state: "Stable" },
  { id: "B3", state: "Stable" },
] as const;

function SectionReveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.98", "start 0.52"] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [110, 0]);
  const opacity = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [0.08, 1]);
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [0.92, 1]);

  return (
    <motion.div ref={ref} className={className} style={{ y, opacity, scale }}>
      {children}
    </motion.div>
  );
}

function Reveal({
  children,
  className,
  delay = 0,
  from = "up",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  from?: "up" | "left" | "right" | "scale";
}) {
  const reduce = useReducedMotion();
  const offset =
    from === "left"
      ? { x: -72, y: 24, scale: 0.96 }
      : from === "right"
        ? { x: 72, y: 24, scale: 0.96 }
        : from === "scale"
          ? { x: 0, y: 36, scale: 0.88 }
          : { x: 0, y: 72, scale: 0.96 };

  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, ...offset }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function HeroPhoto({ alt }: { alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const radius = useTransform(scrollYProgress, [0.15, 0.85], reduce ? [24, 24] : [24, 40]);
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, 48]);

  return (
    <motion.div ref={ref} className="relative aspect-[4/5] min-h-[240px] overflow-hidden sm:aspect-[16/10] md:aspect-[16/9] md:min-h-[280px]" style={{ borderRadius: radius }}>
      <motion.div className="absolute inset-0" style={{ y }}>
        <Image
          src="/landing/hero-warehouse-v2.jpg"
          alt={alt}
          fill
          preload
          quality={90}
          sizes="(max-width: 768px) 100vw, 1180px"
          className="object-cover"
        />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
    </motion.div>
  );
}

function Metric({
  label,
  value,
  max,
  min,
}: {
  label: string;
  value: string;
  max: string;
  min: string;
}) {
  const t = useT();
  return (
    <div>
      <p className="text-[11px] text-[#8a877e]">{t(label)}</p>
      <div className="mt-1 flex items-end justify-between gap-2">
        <p className="text-[24px] leading-none font-semibold tracking-[-0.05em] tabular md:text-[32px]">{value}</p>
        <div className="pb-0.5 text-right text-[10px] leading-tight text-[#8a877e]">
          <p>
            {t("Max")} {max}
          </p>
          <p>
            {t("Min")} {min}
          </p>
        </div>
      </div>
    </div>
  );
}

function ContainerGrid() {
  const t = useT();
  return (
    <div className="grid grid-cols-3 gap-2">
      {CONTAINERS.map((item) => (
        <div
          key={item.id}
          className={`rounded-2xl px-3 py-3 ${item.state === "Watch" ? "bg-primary text-[#141414]" : "bg-white/8 text-white"}`}
        >
          <p className="text-[13px] font-semibold tracking-[-0.03em]">{item.id}</p>
          <p className={`mt-1 text-[11px] ${item.state === "Watch" ? "text-[#141414]/70" : "text-white/55"}`}>{t(item.state)}</p>
        </div>
      ))}
    </div>
  );
}

export function Landing() {
  const t = useT();
  const reduce = useReducedMotion();
  const [appHref, setAppHref] = useState<string | null>(null);
  const productRef = useRef<HTMLElement>(null);
  const { scrollYProgress: productProgress } = useScroll({ target: productRef, offset: ["start end", "start 0.2"] });
  const productY = useTransform(productProgress, [0, 1], reduce ? [0, 0] : [88, 0]);

  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      setAppHref(accountFromUser(data.user).onboarded ? "/app" : "/onboarding");
    });
  }, []);

  const primaryHref = appHref ?? "/signup";
  const primaryLabel = appHref ? t("Open warehouse") : t("Create account");

  return (
    <main className="overflow-x-clip bg-[#f6f5f1] text-[#141414]">
      <section className="relative overflow-hidden px-4 pt-8 pb-10 md:px-8 md:pt-16 md:pb-8">
        <div className="pointer-events-none absolute inset-0 bg-landing-grid opacity-70" />
        <div className="relative mx-auto max-w-[1180px]">
          <Reveal>
            <p className="text-[11px] font-medium tracking-[0.16em] text-[#6b6b66] uppercase md:text-[13px]">{t("Onion storage intelligence")}</p>
            <h1 className="mt-4 max-w-[12ch] text-[36px] leading-[0.96] font-semibold tracking-[-0.06em] sm:text-[48px] md:mt-5 md:text-[84px]">
              {t("Every stack, in view.")}
            </h1>
            <p className="mt-4 max-w-[42ch] text-[15px] leading-relaxed text-[#5c5c57] md:mt-6 md:text-[17px]">
              {t("Onio reads the core, the top, humidity and odour, then shows which container needs attention first.")}
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <Link href={primaryHref} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#141414] px-5 text-[14px] font-medium text-white hover:bg-[#2a2a2a] sm:h-12 sm:px-6">
                {primaryLabel}
                <ArrowUpRight className="size-4" />
              </Link>
              <Link href="/contact" className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover sm:h-12 sm:px-6">
                {t("Book a demo")}
              </Link>
              <Link href="/#product" className="inline-flex h-11 items-center justify-center rounded-full border border-[#d9d6ce] bg-white/70 px-5 text-[14px] font-medium hover:bg-white sm:h-12 sm:px-6">
                {t("See the product")}
              </Link>
            </div>
          </Reveal>

          <motion.div
            className="relative mt-8 md:mt-16"
            initial={reduce ? false : { opacity: 0, y: 72, clipPath: "inset(16% 8% 20% 8% round 36px)" }}
            animate={{ opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0% round 24px)" }}
            transition={{ duration: 1.15, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          >
            <HeroPhoto alt={t("Onion warehouse with stacked crates and a person taking a reading")} />
            <div className="absolute right-3 bottom-3 left-3 hidden grid-cols-4 gap-2 md:grid md:right-6 md:bottom-6 md:left-auto md:w-[460px]">
              {STATS.map((stat, index) => (
                <motion.div
                  key={stat.label}
                  className="rounded-2xl bg-white/92 px-3 py-3 backdrop-blur-md"
                  initial={reduce ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.45 + index * 0.06, ease: [0.22, 1, 0.36, 1] }}
                >
                  <p className="text-[22px] font-semibold tracking-[-0.04em] tabular">{stat.value}</p>
                  <p className="mt-0.5 text-[11px] text-[#5c5c57]">{t(stat.label)}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
          <div className="mt-3 grid grid-cols-2 gap-2 md:hidden">
            {STATS.map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-[#e4e0d6] bg-white px-3 py-3">
                <p className="text-[20px] font-semibold tracking-[-0.04em] tabular">{stat.value}</p>
                <p className="mt-0.5 text-[11px] text-[#5c5c57]">{t(stat.label)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <motion.section
        ref={productRef}
        className="relative z-10 -mt-8 rounded-t-[36px] bg-[#f6f5f1] px-4 pt-12 pb-12 shadow-[0_-28px_70px_rgba(20,20,20,0.08)] md:-mt-16 md:rounded-t-[48px] md:px-8 md:pt-20 md:pb-16"
        style={{ y: productY }}
      >
        <SectionReveal className="mx-auto max-w-[1180px]">
          <p className="text-[11px] font-medium tracking-[0.16em] text-primary-strong uppercase md:text-[13px]">{t("The store")}</p>
          <p className="mt-4 max-w-[22ch] text-[28px] leading-[1.08] font-semibold tracking-[-0.045em] md:mt-5 md:text-[52px]">
            {t("A modern onion warehouse, instrumented like a laboratory.")}
          </p>
          <p className="mt-4 max-w-[54ch] text-[15px] leading-relaxed text-[#5c5c57] md:mt-6 md:text-[16px]">
            {t("Each container becomes a measured stack. The dashboard keeps the night watch, and the morning starts with the pile that changed.")}
          </p>
        </SectionReveal>
      </motion.section>

      <section id="product" className="scroll-mt-20 px-4 pb-6 md:scroll-mt-24 md:px-8">
        <div className="mx-auto grid max-w-[1180px] gap-3 md:gap-4 lg:grid-cols-3">
          <Reveal from="left" className="overflow-hidden rounded-[24px] bg-[#171717] text-white md:rounded-[28px]">
            <div className="p-3 md:p-5">
              <div className="rounded-[18px] bg-white p-4 text-[#141414] md:rounded-[22px] md:p-5">
                <div className="grid grid-cols-2 gap-x-4 gap-y-5">
                  <Metric label="Avg humidity" value="67%" max="80%" min="54%" />
                  <Metric label="Avg temperature" value="27°C" max="31°" min="24°" />
                  <Metric label="Avg core" value="27.1°C" max="30.4°" min="24.8°" />
                  <Metric label="Avg odour" value="0.24" max="0.41" min="0.12" />
                </div>
                <div className="mt-5 flex items-center justify-between text-[11px]">
                  <span className="text-[#6b6b66]">{t("Store condition")}</span>
                  <span className="font-medium text-primary-strong">{t("Stable overnight")}</span>
                </div>
                <div className="relative mt-2 flex h-8 items-end gap-[3px]">
                  {QUALITY_BARS.map((color, i) => (
                    <span key={i} className="flex-1 rounded-[1px]" style={{ height: "100%", background: color }} />
                  ))}
                  <span className="absolute top-[-2px] right-[18%] h-[36px] w-[3px] rounded-full bg-primary-strong" />
                </div>
                <p className="mt-3 text-[12px] text-[#5c5c57]">{t("Four readings stay on one card through the night.")}</p>
              </div>
            </div>
            <div className="px-5 pt-2 pb-5 md:px-6 md:pb-6">
              <h2 className="text-[20px] font-semibold tracking-[-0.03em] md:text-[22px]">{t("Container intelligence")}</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-white/75 md:text-[14px]">{t("Live core, top, humidity and odour, with the overnight range beside each number.")}</p>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="overflow-hidden rounded-[24px] bg-[#1c1c1c] text-white md:rounded-[28px]">
            <div className="p-3 md:p-5">
              <div className="rounded-[18px] bg-white p-4 text-[#141414] md:rounded-[22px] md:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[15px] font-semibold tracking-[-0.03em]">{t("Container A3")}</p>
                    <p className="text-[12px] text-[#6b6b66]">{t("Core and top, last 24 hours")}</p>
                  </div>
                  <span className="rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-medium text-primary-strong">{t("Watch")}</span>
                </div>
                <div className="mt-4 flex items-center justify-between text-[12px] text-[#6b6b66]">
                  <span>{t("Store condition")}</span>
                  <span className="rounded-full bg-[#141414] px-2 py-0.5 text-[11px] text-white">{t("Hold 67% humidity")}</span>
                </div>
                <div className="mt-3 flex h-10 items-end gap-[5px]">
                  {CONDITION_BARS.map((color, i) => (
                    <span
                      key={color}
                      className="flex-1 rounded-sm"
                      style={{ height: `${42 + ((i * 17) % 48)}%`, background: color }}
                    />
                  ))}
                </div>
                <div className="mt-2 flex justify-between text-[10px] text-[#8a877e]">
                  <span>00:00</span>
                  <span>06:00</span>
                  <span>12:00</span>
                  <span>18:00</span>
                  <span>24:00</span>
                </div>
                <p className="mt-4 rounded-2xl bg-[#141414] px-3.5 py-3 text-[12px] leading-relaxed text-white">
                  {t("Core is rising. Check A3 before the night shift.")}
                </p>
              </div>
            </div>
            <div className="px-5 pt-2 pb-5 md:px-6 md:pb-6">
              <h2 className="text-[20px] font-semibold tracking-[-0.03em] md:text-[22px]">{t("Threshold tracker")}</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-white/75 md:text-[14px]">{t("Small changes wait. Spoilage reaches the person who can open the stack.")}</p>
            </div>
          </Reveal>

          <Reveal delay={0.16} from="right" className="relative min-h-[280px] overflow-hidden rounded-[24px] md:min-h-[420px] md:rounded-[28px]">
            <Image src="/landing/aerial-grid.jpg" alt={t("Grid of monitored onion storage rooms")} fill sizes="(max-width: 1024px) 100vw, 33vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-black/10" />
            <div className="absolute top-4 right-4 text-right text-white">
              <p className="text-[12px] font-medium">{t("Room A1")}</p>
              <p className="text-[11px] text-white/75">{t("Active monitoring")}</p>
            </div>
            <div className="absolute top-[38%] left-1/2 w-[58%] -translate-x-1/2 rounded-[18px] border border-white/40 bg-primary/35 p-3 text-center text-white backdrop-blur-[2px]">
              <p className="text-[12px] font-medium">{t("Room A1")}</p>
              <p className="text-[11px] text-white/80">{t("Active monitoring")}</p>
            </div>
            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-[12px] font-medium text-[#141414] shadow-sm">
              {t("Learn more Room A1")}
            </div>
            <div className="absolute right-5 bottom-5 left-5 text-white">
              <h2 className="text-[20px] font-semibold tracking-[-0.03em] md:text-[22px]">{t("Warehouse map")}</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-white/80 md:text-[14px]">{t("Every alert names the room and the container, so the floor stays readable.")}</p>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="alerts" className="scroll-mt-20 px-4 py-14 md:scroll-mt-24 md:px-8 md:py-20">
        <SectionReveal className="mx-auto max-w-[1180px]">
          <p className="text-[11px] font-medium tracking-[0.16em] text-primary-strong uppercase md:text-[13px]">{t("On the floor")}</p>
          <h2 className="mt-3 max-w-[16ch] text-[30px] leading-[1.04] font-semibold tracking-[-0.05em] md:mt-4 md:text-[52px]">
            {t("Every container watched, tracked, and flagged.")}
          </h2>

          <div className="mt-8 grid gap-3 md:mt-10 md:grid-cols-2 md:gap-4 xl:grid-cols-12">
            <Reveal from="left" className="overflow-hidden rounded-[24px] bg-[#141414] p-5 text-white md:col-span-2 md:rounded-[28px] md:p-7 xl:col-span-7 xl:min-h-[420px]">
              <div className="grid h-full gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-end">
                <div>
                  <div className="grid size-10 place-items-center rounded-full bg-white/10 text-primary">
                    <Wifi className="size-4" />
                  </div>
                  <h3 className="mt-5 text-[24px] font-semibold tracking-[-0.04em] md:text-[32px]">{t("Every container tracked")}</h3>
                  <p className="mt-3 max-w-[34ch] text-[14px] leading-relaxed text-white/70 md:text-[15px]">
                    {t("Each paired stack keeps its own live card, so the store is watched container by container.")}
                  </p>
                </div>
                <div className="rounded-[22px] border border-white/10 bg-white/5 p-3 md:p-4">
                  <div className="mb-3 flex items-center justify-between text-[12px] text-white/55">
                    <span>{t("Live store")}</span>
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-[#141414]">{t("6 cards")}</span>
                  </div>
                  <ContainerGrid />
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.08} from="right" className="overflow-hidden rounded-[24px] border border-[#e4e0d6] bg-white p-5 md:rounded-[28px] md:p-7 xl:col-span-5 xl:min-h-[420px]">
              <div className="grid size-10 place-items-center rounded-full bg-primary-soft text-primary-strong">
                <Flag className="size-4" />
              </div>
              <h3 className="mt-5 text-[24px] font-semibold tracking-[-0.04em] md:text-[30px]">{t("Anomalies flagged")}</h3>
              <p className="mt-3 max-w-[36ch] text-[14px] leading-relaxed text-[#5c5c57] md:text-[15px]">
                {t("A container that leaves the store pattern is marked, named, and kept on the floor list.")}
              </p>
              <div className="mt-6 rounded-[22px] bg-[#141414] p-4 text-white">
                <div className="flex items-center justify-between">
                  <p className="text-[15px] font-semibold">{t("Container A3")}</p>
                  <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-medium text-[#141414]">{t("Watch")}</span>
                </div>
                <p className="mt-3 text-[13px] leading-relaxed text-white/70">{t("Core is rising. Check A3 before the night shift.")}</p>
                <div className="mt-4 grid grid-cols-3 gap-2 text-[12px]">
                  <div className="rounded-xl bg-white/8 px-2.5 py-2">
                    <p className="text-white/50">{t("Core")}</p>
                    <p className="mt-1 font-medium tabular">27.1°C</p>
                  </div>
                  <div className="rounded-xl bg-white/8 px-2.5 py-2">
                    <p className="text-white/50">{t("Humidity")}</p>
                    <p className="mt-1 font-medium tabular">67%</p>
                  </div>
                  <div className="rounded-xl bg-white/8 px-2.5 py-2">
                    <p className="text-white/50">{t("Odour")}</p>
                    <p className="mt-1 font-medium tabular">0.24</p>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.04} from="scale" className="rounded-[24px] border border-[#e4e0d6] bg-white p-5 md:rounded-[28px] md:p-6 xl:col-span-4">
              <div className="grid size-10 place-items-center rounded-full bg-primary-soft text-primary-strong">
                <Bell className="size-4" />
              </div>
              <h3 className="mt-4 text-[20px] font-semibold tracking-[-0.03em] md:text-[22px]">{t("Email, Wi-Fi alarms, WhatsApp")}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-[#5c5c57]">{t("The same alert can reach the team by email, WhatsApp, and the warehouse alarm path.")}</p>
              <div className="mt-5 space-y-2">
                {[
                  [t("Email"), t("A3 left the store pattern")],
                  [t("WhatsApp"), t("Check A3 before the night shift.")],
                  [t("Wi-Fi alarm"), t("Warehouse path armed")],
                ].map(([label, body]) => (
                  <div key={label} className="rounded-2xl bg-[#f6f5f1] px-3.5 py-3">
                    <p className="text-[12px] font-medium text-primary-strong">{label}</p>
                    <p className="mt-0.5 text-[13px] text-[#3f3f3a]">{body}</p>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.1} className="rounded-[24px] bg-primary-soft p-5 md:rounded-[28px] md:p-6 xl:col-span-4">
              <div className="grid size-10 place-items-center rounded-full bg-white text-primary-strong">
                <Download className="size-4" />
              </div>
              <h3 className="mt-4 text-[20px] font-semibold tracking-[-0.03em] md:text-[22px]">{t("Download the record")}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-[#3f5a4c]">{t("Export a day, a week, or a custom date range as a CSV when the store needs a file.")}</p>
              <div className="mt-5 overflow-hidden rounded-[18px] bg-white">
                <div className="grid grid-cols-[1.1fr_0.7fr_0.7fr] gap-2 border-b border-[#e4e0d6] px-3 py-2 text-[11px] text-[#8a877e]">
                  <span>{t("Container")}</span>
                  <span>{t("Core")}</span>
                  <span>{t("Humidity")}</span>
                </div>
                {[
                  ["A1", "24.8°C", "64%"],
                  ["A3", "27.1°C", "67%"],
                  ["B2", "25.2°C", "63%"],
                ].map((row) => (
                  <div key={row[0]} className="grid grid-cols-[1.1fr_0.7fr_0.7fr] gap-2 px-3 py-2.5 text-[12px] tabular">
                    <span className="font-medium">{row[0]}</span>
                    <span>{row[1]}</span>
                    <span>{row[2]}</span>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.16} from="right" className="rounded-[24px] border border-[#e4e0d6] bg-white p-5 md:col-span-2 md:rounded-[28px] md:p-6 xl:col-span-4">
              <div className="grid size-10 place-items-center rounded-full bg-primary-soft text-primary-strong">
                <Users className="size-4" />
              </div>
              <h3 className="mt-4 text-[20px] font-semibold tracking-[-0.03em] md:text-[22px]">{t("Teams on one warehouse")}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-[#5c5c57]">{t("Owners can add supervisors and floor staff so everyone sees the same containers.")}</p>
              <div className="mt-5 space-y-2">
                {[
                  ["AK", t("Owner"), t("Full store")],
                  ["SV", t("Supervisor"), t("Floor list")],
                  ["FS", t("Floor staff"), t("Same containers")],
                ].map(([initials, role, scope]) => (
                  <div key={role} className="flex items-center gap-3 rounded-2xl bg-[#f6f5f1] px-3 py-2.5">
                    <span className="grid size-9 place-items-center rounded-full bg-[#141414] text-[11px] font-semibold text-white">{initials}</span>
                    <div>
                      <p className="text-[13px] font-medium">{role}</p>
                      <p className="text-[12px] text-[#6b6b66]">{scope}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </SectionReveal>
      </section>

      <section className="px-4 py-8 md:px-8">
        <SectionReveal className="mx-auto grid max-w-[1180px] items-center gap-8 lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] lg:gap-10">
          <Reveal from="left">
            <div className="mb-4 grid size-11 place-items-center rounded-full bg-primary-soft text-primary-strong md:mb-5">
              <span className="text-[18px] font-semibold">24</span>
            </div>
            <h2 className="text-[30px] leading-[1.04] font-semibold tracking-[-0.05em] md:text-[52px]">{t("24-hour store trend")}</h2>
            <p className="mt-4 max-w-[40ch] text-[15px] leading-relaxed text-[#5c5c57] md:mt-5 md:text-[16px]">
              {t("Core temperature, humidity and odour stay on one chart, so a slow change is visible before the smell reaches the aisle.")}
            </p>
            <Link
              href="/#hardware"
              className="mt-6 inline-flex h-11 items-center gap-3 rounded-full bg-primary pr-2 pl-5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover md:mt-8 md:h-12"
            >
              {t("Learn more")}
              <span className="grid size-8 place-items-center rounded-full bg-[#141414] text-white">
                <ArrowUpRight className="size-4" />
              </span>
            </Link>
          </Reveal>
          <Reveal delay={0.1} from="right" className="overflow-hidden rounded-[24px] border border-[#e4e0d6] bg-white p-4 md:rounded-[28px] md:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[13px] font-medium">{t("Store trend")}</p>
                <p className="text-[12px] text-[#8a877e]">{t("Container A1")}</p>
              </div>
              <span className="rounded-full border border-[#e4e0d6] px-3 py-1 text-[12px] text-[#5c5c57]">{t("Conditions")}</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-[12px] text-[#6b6b66]">
              <p>
                {t("Past night")}
                <span className="mt-0.5 block font-medium text-[#141414]">{t("Last 24 hours")}</span>
              </p>
              <p>
                {t("This morning")}
                <span className="mt-0.5 block font-medium text-[#141414]">{t("Live now")}</span>
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between text-[12px]">
              <span className="text-[#6b6b66]">{t("Store quality")}</span>
              <span className="font-medium text-primary-strong">{t("Stable")}</span>
            </div>
            <div className="mt-2 flex h-3 overflow-hidden rounded-full">
              {QUALITY_BARS.map((color, i) => (
                <span key={i} className="flex-1" style={{ background: color }} />
              ))}
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-[140px_minmax(0,1fr)]">
              <div className="space-y-2 text-[12px]">
                <p className="text-[#8a877e]">{t("Local station")}</p>
                {[
                  [t("Humidity"), "67%"],
                  [t("Core"), "27.1°C"],
                  [t("Top"), "24.6°C"],
                  [t("Odour"), "0.24"],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-3">
                    <span className="text-[#6b6b66]">{label}</span>
                    <span className="font-medium tabular">{value}</span>
                  </div>
                ))}
              </div>
              <div className="relative">
                <svg viewBox="0 0 420 180" className="h-[150px] w-full md:h-[180px]" aria-hidden="true">
                  <defs>
                    <linearGradient id="onioTrend" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#f0a43a" stopOpacity="0.55" />
                      <stop offset="55%" stopColor="#3ecf8e" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#118452" stopOpacity="0.04" />
                    </linearGradient>
                  </defs>
                  <path d="M0 118 C50 112 80 78 130 86 C190 96 220 52 280 60 C330 66 370 40 420 48 L420 180 L0 180 Z" fill="url(#onioTrend)" />
                  <path d="M0 118 C50 112 80 78 130 86 C190 96 220 52 280 60 C330 66 370 40 420 48" fill="none" stroke="#c9842a" strokeWidth="2.5" />
                  <line x1="210" x2="210" y1="18" y2="168" stroke="#141414" strokeDasharray="3 4" strokeWidth="1" />
                </svg>
                <div className="absolute top-6 left-[38%] rounded-xl bg-[#141414] px-3 py-2 text-[11px] leading-relaxed text-white shadow-lg md:top-8 md:left-[42%]">
                  <p>{t("Core")} 27.1°C</p>
                  <p>{t("Humidity")} 67%</p>
                  <p>{t("Odour")} 0.24</p>
                </div>
                <div className="mt-1 flex justify-between text-[10px] text-[#8a877e]">
                  <span>12:00</span>
                  <span>15:00</span>
                  <span>18:00</span>
                  <span>21:00</span>
                  <span>00:00</span>
                </div>
              </div>
            </div>
          </Reveal>
        </SectionReveal>
      </section>

      <section id="hardware" className="scroll-mt-20 px-4 py-10 md:scroll-mt-24 md:px-8 md:py-12">
        <SectionReveal className="mx-auto grid max-w-[1180px] overflow-hidden rounded-[24px] bg-white md:rounded-[32px] lg:grid-cols-2">
          <Reveal from="left" className="relative min-h-[260px] bg-[#f3f1eb] md:min-h-[420px]">
            <Image src="/landing/hardware-module-v6.jpg" alt={t("Closed white Onio module with the name printed on top")} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </Reveal>
          <Reveal delay={0.08} from="right" className="flex flex-col justify-center p-5 md:p-12">
            <p className="text-[11px] font-medium tracking-[0.16em] text-primary-strong uppercase md:text-[13px]">{t("The module")}</p>
            <h2 className="mt-3 text-[28px] leading-[1.05] font-semibold tracking-[-0.045em] md:mt-4 md:text-[44px]">{t("A quiet module for a working store.")}</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#5c5c57] md:mt-5 md:text-[16px]">
              {t("It sits with the stack, reads the container through the night, and keeps the warehouse on one screen.")}
            </p>
            <div className="relative mt-6 aspect-[4/3] overflow-hidden rounded-[18px] md:mt-8 md:rounded-[22px]">
              <Image src="/landing/hardware-installed-v6.jpg" alt={t("White Onio module mounted beside onion crates")} fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" />
            </div>
          </Reveal>
        </SectionReveal>
      </section>

      <section id="how" className="scroll-mt-20 px-4 py-14 md:scroll-mt-24 md:px-8 md:py-20">
        <SectionReveal className="mx-auto max-w-[1180px]">
          <p className="text-[11px] font-medium tracking-[0.16em] text-primary-strong uppercase md:text-[13px]">{t("How it works")}</p>
          <h2 className="mt-3 max-w-[16ch] text-[30px] leading-[1.04] font-semibold tracking-[-0.05em] md:mt-4 md:text-[52px]">{t("Three steps from crate to decision.")}</h2>
          <div className="mt-8 grid gap-3 md:mt-10 md:grid-cols-3 md:gap-4">
            {HOW.map((step, index) => (
              <Reveal key={step.n} delay={index * 0.1} from={index === 0 ? "left" : index === 2 ? "right" : "up"} className="overflow-hidden rounded-[24px] border border-[#e4e0d6] bg-white md:rounded-[28px]">
                <div className="relative aspect-[4/3] bg-[#f6f5f1]">
                  <Image src={step.image} alt={t(step.title)} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />
                </div>
                <div className="p-5 md:p-6">
                  <p className="font-mono text-[12px] text-[#8a877e]">{step.n}</p>
                  <h3 className="mt-3 text-[18px] font-semibold tracking-[-0.03em] md:text-[20px]">{t(step.title)}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#5c5c57] md:text-[14.5px]">{t(step.body)}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </SectionReveal>
      </section>

      <section className="relative">
        <div className="sticky top-[64px] px-4 pb-6 md:top-[72px] md:px-8 md:pb-8">
          <Reveal from="scale" className="relative mx-auto min-h-[280px] max-w-[1180px] overflow-hidden rounded-[24px] md:min-h-[420px] md:rounded-[32px]">
            <Image src="/landing/sensor-room-v6.jpg" alt={t("Onion storage room with Onio modules on the racks")} fill sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/15 to-transparent" />
            <div className="absolute bottom-6 left-5 max-w-[18ch] text-white md:bottom-12 md:left-12">
              <p className="text-[11px] tracking-[0.16em] uppercase md:text-[13px]">{t("Sensor room")}</p>
              <h2 className="mt-2 text-[28px] leading-[1.05] font-semibold tracking-[-0.04em] md:mt-3 md:text-[48px]">{t("Every stack, measured.")}</h2>
            </div>
          </Reveal>
        </div>
        <div className="h-[18vh] md:h-[28vh]" />
      </section>

      <section id="faq" className="relative z-10 -mt-16 scroll-mt-20 rounded-t-[32px] bg-[#f6f5f1] px-4 py-14 shadow-[0_-24px_60px_rgba(20,20,20,0.08)] md:-mt-20 md:scroll-mt-24 md:rounded-t-[40px] md:px-8 md:py-20">
        <SectionReveal className="mx-auto grid max-w-[1180px] gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-10">
          <Reveal from="left">
            <p className="text-[11px] font-medium tracking-[0.16em] text-primary-strong uppercase md:text-[13px]">{t("FAQ")}</p>
            <h2 className="mt-3 text-[30px] font-semibold tracking-[-0.045em] md:mt-4 md:text-[36px]">{t("Questions, answered.")}</h2>
            <Link href="/contact" className="mt-4 inline-block text-[14px] font-medium hover:underline">
              {t("Book a demo")}
            </Link>
            <a href={`mailto:${CONTACT_EMAIL}`} className="mt-2 block text-[14px] text-[#5c5c57] hover:underline">
              {CONTACT_EMAIL}
            </a>
          </Reveal>
          <Reveal delay={0.08} from="right" className="divide-y divide-[#e4e0d6] rounded-[24px] border border-[#e4e0d6] bg-white md:rounded-[28px]">
            {FAQS.map((item) => (
              <details key={item.q} className="group px-4 py-4 md:px-5">
                <summary className="cursor-pointer list-none text-[14px] font-medium marker:content-none md:text-[15px]">
                  <span className="flex items-center justify-between gap-4">
                    {t(item.q)}
                    <span className="text-[#8a877e] group-open:hidden">+</span>
                    <span className="hidden text-[#8a877e] group-open:inline">–</span>
                  </span>
                </summary>
                <p className="mt-2 text-[13px] leading-relaxed text-[#5c5c57] md:text-[14px]">{t(item.a)}</p>
              </details>
            ))}
          </Reveal>
        </SectionReveal>
      </section>

      <section className="relative z-10 bg-[#f6f5f1] px-4 pb-6 md:px-8">
        <Reveal from="scale" className="mx-auto grid max-w-[1180px] overflow-hidden rounded-[24px] bg-[#111111] text-white md:rounded-[32px] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div className="px-5 py-10 md:px-14 md:py-20">
            <h2 className="max-w-[14ch] text-[30px] leading-[1.04] font-semibold tracking-[-0.05em] md:text-[56px]">
              {t("Know which container to open first.")}
            </h2>
            <p className="mt-4 max-w-[42ch] text-[15px] leading-relaxed text-white/70 md:mt-5 md:text-[16px]">
              {t("Create the warehouse, pair the modules, and start the night with a live store.")}
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-3">
              <Link href="/contact" className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover sm:h-12 sm:px-6">
                {t("Book a demo")}
                <ArrowUpRight className="size-4" />
              </Link>
              <Link href={primaryHref} className="inline-flex h-11 items-center justify-center rounded-full border border-white/20 px-5 text-[14px] font-medium text-white hover:bg-white/10 sm:h-12 sm:px-6">
                {primaryLabel}
              </Link>
            </div>
          </div>
          <div className="relative min-h-[220px] lg:min-h-full">
            <Image src="/landing/cta-monitor-v6.jpg" alt={t("White Onio module linked to an onion crate by green digital traces")} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
        </Reveal>
      </section>
    </main>
  );
}

"use client";

import { motion, useReducedMotion } from "framer-motion";

import { useT } from "@/lib/store";

const BARS = [34, 42, 48, 58, 70, 82, 88, 80, 68, 56, 46, 38];
const STACKS = [
  "ok", "ok", "ok", "ok",
  "ok", "ok", "ok", "watch",
  "ok", "ok", "ok", "ok",
] as const;

function CardShell({
  children,
  title,
  body,
  tone,
}: {
  children: React.ReactNode;
  title: string;
  body: string;
  tone: string;
}) {
  return (
    <article className={`relative overflow-hidden rounded-[28px] ${tone} p-3 shadow-[0_18px_40px_-28px_rgba(16,32,22,0.55)] md:p-3.5`}>
      <div className="rounded-[22px] bg-white p-4 shadow-[0_10px_24px_-18px_rgba(0,0,0,0.35)]">{children}</div>
      <div className="px-2 pt-3.5 pb-1.5 text-white">
        <h3 className="text-[18px] font-medium tracking-[-0.03em]">{title}</h3>
        <p className="mt-1 text-[12.5px] leading-relaxed text-white/75">{body}</p>
      </div>
    </article>
  );
}

export function InsightCards() {
  const t = useT();
  const reduce = useReducedMotion();

  return (
    <div className="mt-8 grid gap-4 md:mt-10 md:grid-cols-3 md:gap-4">
      <CardShell
        tone="bg-[linear-gradient(160deg,#1f6b3a_0%,#143822_58%,#0f2418_100%)]"
        title={t("Stack readings")}
        body={t("Live temperature, humidity and spoilage from inside the stack.")}
      >
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: t("Core"), value: "27.1°", hint: t("Inside the stack") },
            { label: t("Humidity"), value: "64%", hint: t("Air around the lot") },
            { label: t("Top"), value: "26.4°", hint: t("Near the surface") },
            { label: t("Spoilage"), value: t("Normal"), hint: t("No rise on this stack") },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl bg-[#f6f7f4] px-3 py-2.5">
              <p className="text-[11px] text-[#6b6b66]">{item.label}</p>
              <p className="mt-1 text-[22px] leading-none font-semibold tracking-[-0.04em]">{item.value}</p>
              <p className="mt-1.5 text-[10.5px] text-[#8a8a84]">{item.hint}</p>
            </div>
          ))}
        </div>
        <div className="mt-3">
          <div className="flex items-center justify-between text-[12px]">
            <p className="font-medium">{t("Stack condition")}</p>
            <p className="font-medium text-[#118452]">{t("Stable")}</p>
          </div>
          <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-gradient-to-r from-[#ef6a4a] via-[#e2c15a] to-[#3ecf8e]">
            <motion.span
              className="absolute top-1/2 h-3.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#141414]"
              initial={reduce ? false : { left: "18%" }}
              whileInView={{ left: "74%" }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </div>
      </CardShell>

      <CardShell
        tone="bg-[linear-gradient(160deg,#187a45_0%,#125433_55%,#0d2a1b_100%)]"
        title={t("Stack trend")}
        body={t("See how the stack moved, hour by hour.")}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[15px] font-semibold tracking-[-0.02em]">{t("Stack B4")}</p>
            <p className="text-[12px] text-[#6b6b66]">{t("Nashik store")}</p>
          </div>
          <span className="rounded-full bg-[#ecfaf3] px-2.5 py-1 text-[11px] font-medium text-[#118452]">{t("Live")}</span>
        </div>
        <div className="mt-4 flex h-[88px] items-end gap-1.5">
          {BARS.map((height, index) => (
            <motion.span
              key={index}
              className="flex-1 rounded-t-[5px]"
              style={{ background: height > 64 ? "#3ecf8e" : height > 50 ? "#d7c36a" : "#e08a4c" }}
              initial={reduce ? false : { height: 8 }}
              whileInView={{ height: `${height}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.55, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
            />
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[10px] text-[#8a8a84]">
          <span>00:00</span>
          <span>12:00</span>
          <span>24:00</span>
        </div>
        <div className="mt-3 rounded-2xl bg-[#163222] px-3.5 py-3 text-white">
          <p className="text-[11px] font-medium text-[#3ecf8e]">{t("Insights")}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-white/85">{t("The stack stayed steady through the night.")}</p>
        </div>
      </CardShell>

      <CardShell
        tone="bg-[linear-gradient(160deg,#1a5c38_0%,#123524_55%,#0c1f16_100%)]"
        title={t("Store map")}
        body={t("The store map names the crate that needs a look.")}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[15px] font-semibold tracking-[-0.02em]">{t("Area 2")}</p>
            <p className="text-[12px] text-[#6b6b66]">{t("Active monitoring")}</p>
          </div>
          <span className="rounded-full bg-[#fff4e8] px-2.5 py-1 text-[11px] font-medium text-[#b86e00]">{t("1 to check")}</span>
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2">
          {STACKS.map((state, index) => (
            <motion.div
              key={index}
              className={`flex aspect-square items-center justify-center rounded-xl text-[11px] font-medium ${
                state === "watch" ? "bg-[#f4c15d] text-[#3b2a08]" : "bg-[#e7f7ee] text-[#118452]"
              }`}
              initial={reduce ? false : { opacity: 0, scale: 0.86 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: index * 0.03 }}
            >
              {String.fromCharCode(65 + Math.floor(index / 4))}
              {(index % 4) + 1}
            </motion.div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#f6f7f4] px-3 py-2.5">
          <p className="text-[13px] font-medium">{t("Stack B4")}</p>
          <p className="text-[12px] font-medium text-[#b86e00]">{t("Watch")}</p>
        </div>
      </CardShell>
    </div>
  );
}

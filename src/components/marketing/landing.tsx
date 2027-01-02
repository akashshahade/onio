"use client";

import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

import { InsightCards } from "@/components/marketing/insight-cards";
import { Testimonials } from "@/components/marketing/testimonials";
import { FAQS } from "@/content/faq";
import { accountFromUser } from "@/lib/account";
import { CONTACT_EMAIL } from "@/lib/site";
import { useKosha, useT } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";

const SIGNALS = [
  {
    name: "Temperature",
    why: "Trouble often starts in the middle of the stack, while the outside still looks fine.",
  },
  {
    name: "Humidity",
    why: "The air around the onions tells you when the store is getting too wet or too dry.",
  },
  {
    name: "Early spoilage",
    why: "Onio notices the first signs of rot before the smell reaches the aisle.",
  },
] as const;

const STEPS = [
  { title: "Mount the module", body: "Fix it to the crate or rack, with the sensors in the stack." },
  { title: "Connect it from your phone", body: "Plug it in and join it to your Wi-Fi." },
  { title: "Open the right stack", body: "Start with the container Onio has marked, and leave the healthy ones closed." },
] as const;

const WRAP = "mx-auto max-w-[1180px] px-4 md:px-8";
const H2 = "text-[32px] leading-[1.08] font-medium tracking-[-0.03em] text-balance md:text-[52px]";
const LEAD = "text-[16px] leading-relaxed text-[#575754] md:text-[18px]";

function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Landing() {
  const t = useT();
  const lang = useKosha()?.lang ?? "en";
  const stop = lang === "en" ? ". " : "। ";
  const reduce = useReducedMotion();
  const [appHref, setAppHref] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      setAppHref(accountFromUser(data.user).onboarded ? "/app" : "/onboarding");
    });
  }, []);

  const accountHref = appHref ?? "/signup";
  const accountLabel = appHref ? t("Open warehouse") : t("Create account");

  return (
    <main className="overflow-x-clip text-[#141414]">
      <section className={`${WRAP} pt-8 pb-6 md:pt-14 md:pb-10`}>
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-10">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 22 }}
            animate={reduce ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <h1 className="max-w-[12ch] text-[42px] leading-[1.02] font-medium tracking-[-0.04em] sm:text-[56px] lg:text-[68px]">
              {t("Catch onion rot before it spreads.")}
            </h1>
            <p className={`${LEAD} mt-5 max-w-[40ch]`}>
              <span className="rounded-[4px] bg-[#d8f6e6] px-1 font-medium text-[#0f6b42]">
                {t("AI-powered onion storage")}
              </span>
              {stop}
              {t("Sensors on every stack. The app shows which crate to open first.")}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/contact" className="inline-flex h-12 items-center rounded-full bg-primary px-6 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover">
                {t("Book a demo")}
              </Link>
              <Link href={accountHref} className="inline-flex h-12 items-center rounded-full border border-[#d4d4cf] px-6 text-[15px] font-medium transition-colors hover:bg-white">
                {accountLabel}
              </Link>
            </div>
          </motion.div>
          <motion.div
            className="relative mx-auto flex min-h-[280px] w-full max-w-[560px] items-center justify-center md:min-h-[360px] lg:min-h-[580px]"
            initial={reduce ? false : { opacity: 0, y: 28, scale: 0.96 }}
            animate={reduce ? undefined : { opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(62,207,142,0.28),transparent_70%)]" />
            <div className="absolute bottom-[12%] h-10 w-[58%] rounded-[100%] bg-[#141414]/12 blur-2xl" />
            <motion.div
              className="relative w-[86%] max-w-[440px]"
              animate={reduce ? undefined : { y: [0, -8, 0] }}
              transition={{ duration: 5.6, repeat: Infinity, ease: "easeInOut" }}
            >
              <Image
                src="/landing/module-hero.png"
                alt={t("The Onio module, shown on its own")}
                width={698}
                height={690}
                preload
                quality={90}
                sizes="(max-width: 1024px) 86vw, 440px"
                className="h-auto w-full drop-shadow-[0_34px_48px_rgba(20,20,20,0.22)]"
              />
            </motion.div>
          </motion.div>
        </div>
      </section>

      <section className={`${WRAP} pt-16 md:pt-24`}>
        <Reveal className="grid gap-5 lg:grid-cols-2 lg:gap-16">
          <h2 className={H2}>{t("Rot starts inside the stack.")}</h2>
          <p className={`${LEAD} lg:pt-2`}>
            {t("The outer onions can look fine while the centre warms. Onio watches three signals, day and night.")}
          </p>
        </Reveal>
        <div className="mt-8 border-t border-[#d9d9d4] md:mt-12">
          {SIGNALS.map((signal, index) => (
            <Reveal key={signal.name} delay={index * 0.06}>
              <div className="grid gap-2 border-b border-[#d9d9d4] py-5 md:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] md:gap-10 md:py-7">
                <h3 className="text-[20px] font-medium tracking-[-0.02em] md:text-[24px]">{t(signal.name)}</h3>
                <p className="max-w-[56ch] text-[15px] leading-relaxed text-[#575754] md:text-[16px]">{t(signal.why)}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="product" className={`${WRAP} scroll-mt-20 pt-16 md:pt-24`}>
        <Reveal className="mx-auto max-w-[720px] text-center">
          <h2 className={H2}>{t("The whole store on one screen.")}</h2>
          <p className={`${LEAD} mt-4`}>
            <span className="rounded-[4px] bg-[#d8f6e6] px-1 font-medium text-[#0f6b42]">
              {t("AI-powered onion storage")}
            </span>
            {stop}
            {t("Open the app on a phone or a computer, in English, Hindi or Marathi.")}
          </p>
        </Reveal>
        <Reveal delay={0.08}>
          <InsightCards />
        </Reveal>
      </section>

      <section id="hardware" className={`${WRAP} scroll-mt-20 pt-16 md:pt-24`}>
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12">
          <Reveal>
            <h2 className={H2}>{t("One module for each stack.")}</h2>
            <p className={`${LEAD} mt-5`}>
              {t("It mounts on the crate and shows the stack on its own display. Anyone on the floor can check it without opening the app.")}
            </p>
          </Reveal>
          <Reveal>
            <div className="relative mx-auto flex min-h-[280px] max-w-[460px] items-center justify-center">
              <div className="absolute inset-[18%] rounded-full bg-[radial-gradient(circle,rgba(20,20,20,0.06),transparent_70%)]" />
              <Image
                src="/landing/module-hero.png"
                alt={t("The Onio module, shown on its own")}
                width={698}
                height={690}
                quality={90}
                sizes="(max-width: 1024px) 80vw, 420px"
                className="relative h-auto w-[78%] drop-shadow-[0_24px_36px_rgba(20,20,20,0.16)]"
              />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="mt-16 bg-[#111111] text-white md:mt-24">
        <div className="relative aspect-[4/5] sm:aspect-[16/9] lg:aspect-[2.2/1]">
          <Image src="/landing/store-v8.jpg" alt={t("A store aisle with an Onio module on every stack of onions")} fill quality={90} sizes="100vw" className="object-cover" />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#111111] to-transparent" />
        </div>
        <div className={`${WRAP} relative -mt-16 pb-14 md:-mt-24 md:pb-20`}>
          <Reveal>
            <h2 className={`${H2} max-w-[16ch]`}>{t("It acts after the store is closed.")}</h2>
            <p className="mt-5 max-w-[46ch] text-[16px] leading-relaxed text-white/70 md:text-[18px]">
              {t("When a stack needs attention, the module can switch on the fans and cooling you already use.")}
            </p>
          </Reveal>
        </div>
      </section>

      <section id="how" className={`${WRAP} scroll-mt-20 pt-16 md:pt-24`}>
        <Reveal>
          <h2 className={H2}>{t("Running in three steps.")}</h2>
        </Reveal>
        <ol className="mt-8 grid gap-8 md:mt-12 md:grid-cols-3 md:gap-12">
          {STEPS.map((step, index) => (
            <Reveal key={step.title} delay={index * 0.08}>
              <li className="border-t border-[#141414] pt-5">
                <span className="font-display text-[15px] text-[#7a7a76]">{index + 1}</span>
                <h3 className="mt-5 text-[22px] font-medium tracking-[-0.02em] md:mt-8 md:text-[26px]">{t(step.title)}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#575754] md:text-[16px]">{t(step.body)}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      <Reveal>
        <Testimonials />
      </Reveal>

      <section id="faq" className={`${WRAP} scroll-mt-20 pt-16 md:pt-24`}>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-16">
          <Reveal>
            <h2 className={H2}>{t("Questions")}</h2>
            <p className="mt-4 text-[15px] text-[#575754]">
              {t("Ask us anything else at")}{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-[#141414] underline underline-offset-4">
                {CONTACT_EMAIL}
              </a>
            </p>
          </Reveal>
          <Reveal>
            <div className="border-t border-[#d9d9d4]">
              {FAQS.map((item) => (
                <details key={item.q} className="group border-b border-[#d9d9d4]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px] font-medium tracking-[-0.01em] [&::-webkit-details-marker]:hidden">
                    {t(item.q)}
                    <Plus className="size-5 shrink-0 text-[#7a7a76] transition-transform duration-200 group-open:rotate-45" aria-hidden="true" />
                  </summary>
                  <p className="max-w-[62ch] pb-6 text-[15px] leading-relaxed text-[#575754] md:text-[16px]">{t(item.a)}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className={`${WRAP} py-16 md:py-24`}>
        <Reveal>
          <div className="grid overflow-hidden rounded-[20px] bg-[#0b0b0c] text-white md:rounded-[28px] lg:grid-cols-2">
            <div className="flex flex-col justify-center px-6 py-12 md:px-14 md:py-20">
              <h2 className={H2}>{t("See it on your own onions.")}</h2>
              <p className="mt-5 max-w-[40ch] text-[16px] leading-relaxed text-white/70 md:text-[18px]">
                {t("Tell us how many stacks you store. We will walk you through the module and the app.")}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/contact" className="inline-flex h-12 items-center rounded-full bg-primary px-6 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover">
                  {t("Book a demo")}
                </Link>
                <Link href={accountHref} className="inline-flex h-12 items-center rounded-full border border-white/25 px-6 text-[15px] font-medium transition-colors hover:bg-white/10">
                  {accountLabel}
                </Link>
              </div>
            </div>
            <div className="relative min-h-[280px] lg:min-h-[480px]">
              <Image src="/landing/night-v8.jpg" alt={t("An Onio module and three red onions in low light")} fill quality={90} sizes="(max-width: 1024px) 100vw, 590px" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-b from-[#0b0b0c] to-transparent to-25% lg:bg-gradient-to-r lg:to-40%" />
            </div>
          </div>
        </Reveal>
      </section>
    </main>
  );
}

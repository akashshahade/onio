"use client";

import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { FAQS } from "@/content/faq";
import { accountFromUser } from "@/lib/account";
import { CONTACT_EMAIL } from "@/lib/site";
import { useT } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/* Every figure on this page comes from the module firmware or the app. Update them together. */

const FACTS = [
  { value: "15 s", label: "between readings sent to the app" },
  { value: "2", label: "probes per stack: core and top" },
  { value: "3", label: "signals: temperature, humidity, spoilage gas" },
  { value: "4", label: "outputs for fans, cooling and UV-C" },
] as const;

const SIGNALS = [
  {
    name: "Core temperature",
    why: "A warm core usually means rot or a blocked air path. Onio reads the core and the top, so you can see the gap between them.",
    limit: "Above 30 °C",
  },
  {
    name: "Humidity",
    why: "Too humid invites sprouting and mould. Too dry and the onions lose weight you could have sold.",
    limit: "Above 70%",
  },
  {
    name: "Spoilage gas",
    why: "Rotting onions give off hydrogen sulphide. Each module learns the normal level for its own stack and watches for a rise.",
    limit: "30% over normal",
  },
] as const;

const SCREEN_POINTS = [
  { title: "See what changed", body: "Each container has one card with its live readings. The ones that need attention are marked." },
  { title: "Know what to check", body: "Every alert names the container, the reading that moved and the first thing to look at." },
  { title: "Keep the record", body: "Export a day, a week or your own date range as a CSV file." },
] as const;

const SPECS = [
  { name: "Temperature and humidity", value: "2 × SHT40 probes, core and top" },
  { name: "Spoilage gas", value: "MQ-136 hydrogen sulphide sensor" },
  { name: "Outputs", value: "4 relays: fan, cooling, UV-C, spare" },
  { name: "Display", value: "0.96-inch OLED" },
  { name: "Connection", value: "Wi-Fi, set up from a phone" },
  { name: "Power", value: "5 V, 2 A adapter" },
] as const;

const RULES = [
  { when: "Core passes 30 °C", then: "Fan and cooling switch on" },
  { when: "Humidity passes 70%", then: "UV-C lamp switches on" },
  { when: "Gas rises 30% over normal", then: "UV-C switches on and the display shows an alarm" },
] as const;

const STEPS = [
  { title: "Mount the module", body: "Fix it to the crate or rack. Place one probe in the centre of the stack and one near the top." },
  { title: "Connect it from your phone", body: "Plug it in, join the module’s own hotspot and choose your Wi-Fi network." },
  { title: "Open the right stack", body: "Start the morning with the container Onio has marked, and leave the healthy ones closed." },
] as const;

const WRAP = "mx-auto max-w-[1180px] px-4 md:px-8";
const H2 = "text-[32px] leading-[1.08] font-medium tracking-[-0.03em] text-balance md:text-[52px]";
const LEAD = "text-[16px] leading-relaxed text-[#575754] md:text-[18px]";

/** Eases in with the scroll in CSS alone, so the content is always there without it. */
function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("reveal", className)}>{children}</div>;
}
export function Landing() {
  const t = useT();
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
      <section className={`${WRAP} pt-10 md:pt-20`}>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-end lg:gap-16">
          <h1 className="max-w-[11ch] text-[46px] leading-[0.98] font-medium tracking-[-0.04em] sm:text-[64px] md:text-[88px]">
            {t("Catch onion rot before it spreads.")}
          </h1>
          <div>
            <p className={LEAD}>
              {t("Onio is a sensor module and app for onion stores. It measures the inside of every stack, day and night, and shows your team which one to open first.")}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/contact" className="inline-flex h-12 items-center rounded-full bg-primary px-6 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover">
                {t("Book a demo")}
              </Link>
              <Link href={accountHref} className="inline-flex h-12 items-center rounded-full border border-[#d4d4cf] px-6 text-[15px] font-medium transition-colors hover:bg-white">
                {accountLabel}
              </Link>
            </div>
          </div>
        </div>

        <div className="relative mt-10 aspect-[4/5] overflow-hidden rounded-[20px] bg-[#2b2c2e] sm:aspect-[16/9] md:mt-16 md:rounded-[28px]">
          <Image
            src="/landing/hero-v8.jpg"
            alt={t("An Onio module mounted on a crate of red onions")}
            fill
            preload
            quality={90}
            sizes="(max-width: 1180px) 100vw, 1180px"
            className="object-cover"
          />
        </div>

        <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 md:mt-12 md:grid-cols-4">
          {FACTS.map((fact) => (
            <div key={fact.label} className="flex flex-col-reverse justify-end">
              <dt className="mt-1 max-w-[22ch] text-[14px] leading-snug text-[#575754]">{t(fact.label)}</dt>
              <dd className="font-display text-[34px] leading-none font-medium tracking-[-0.03em] md:text-[44px]">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={`${WRAP} pt-24 md:pt-40`}>
        <Reveal className="grid gap-5 lg:grid-cols-2 lg:gap-16">
          <h2 className={H2}>{t("A stack spoils from the inside.")}</h2>
          <p className={`${LEAD} lg:pt-2`}>
            {t("By the time the smell reaches the aisle, the onions around the first bad one are already soft. Onio watches three signs inside the stack, around the clock.")}
          </p>
        </Reveal>
        <Reveal className="mt-10 border-t border-[#d9d9d4] md:mt-16">
          {SIGNALS.map((signal) => (
            <div key={signal.name} className="grid gap-2 border-b border-[#d9d9d4] py-6 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)_minmax(0,0.5fr)] md:gap-10 md:py-8">
              <h3 className="text-[20px] font-medium tracking-[-0.02em] md:text-[24px]">{t(signal.name)}</h3>
              <p className="max-w-[56ch] text-[15px] leading-relaxed text-[#575754] md:text-[16px]">{t(signal.why)}</p>
              <p className="text-[14px] text-[#575754] md:text-right">
                <span className="block text-[13px] text-[#7a7a76]">{t("Flagged at")}</span>
                <span className="font-medium text-primary-strong">{t(signal.limit)}</span>
              </p>
            </div>
          ))}
        </Reveal>
        <p className="mt-4 text-[13px] text-[#7a7a76]">{t("These are the limits built into the module.")}</p>
      </section>

      <section id="product" className={`${WRAP} scroll-mt-20 pt-24 md:pt-40`}>
        <Reveal className="max-w-[720px]">
          <h2 className={H2}>{t("The whole store on one screen.")}</h2>
          <p className={`${LEAD} mt-5`}>{t("Open the app on a phone or a computer, in English, Hindi or Marathi.")}</p>
        </Reveal>
        <Reveal className="mt-10 overflow-hidden rounded-[14px] border border-[#dcdcd7] bg-white shadow-[0_30px_80px_-40px_rgba(20,20,20,0.35)] md:mt-14 md:rounded-[20px]">
          <div className="relative aspect-[4/5] sm:aspect-[1360/900]">
            <Image
              src="/landing/app-overview-v8.webp"
              alt={t("Onio app overview with two containers, one marked for attention")}
              fill
              quality={90}
              sizes="(max-width: 640px) 190vw, 1180px"
              className="object-cover object-left-top"
            />
          </div>
        </Reveal>
        <p className="mt-4 text-[13px] text-[#7a7a76]">{t("The Onio app, showing our demo warehouse.")}</p>
        <div className="mt-10 grid gap-8 md:mt-14 md:grid-cols-3 md:gap-12">
          {SCREEN_POINTS.map((point) => (
            <div key={point.title}>
              <h3 className="text-[20px] font-medium tracking-[-0.02em]">{t(point.title)}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#575754]">{t(point.body)}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="hardware" className={`${WRAP} scroll-mt-20 pt-24 md:pt-40`}>
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-10">
          <Reveal>
            <h2 className={H2}>{t("One module for each stack.")}</h2>
            <p className={`${LEAD} mt-5`}>
              {t("It mounts on the crate, reads the stack and shows the numbers on its own display. Anyone on the floor can check it without opening the app.")}
            </p>
          </Reveal>
          <Reveal>
            <Image
              src="/landing/module-v8.webp"
              alt={t("The Onio module, a pale enclosure with a small display on its sloped front")}
              width={1450}
              height={990}
              quality={90}
              sizes="(max-width: 1024px) 100vw, 680px"
              className="h-auto w-full"
            />
          </Reveal>
        </div>

        <div className="mt-6 grid items-center gap-8 md:mt-12 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <Image
              src="/landing/inside-v8.webp"
              alt={t("The module opened up: lid and display, circuit board with gas sensor and relays, and base")}
              width={1460}
              height={1250}
              quality={90}
              sizes="(max-width: 1024px) 100vw, 560px"
              className="h-auto w-full"
            />
          </Reveal>
          <Reveal>
            <h3 className="text-[24px] font-medium tracking-[-0.025em] md:text-[32px]">{t("What’s inside")}</h3>
            <dl className="mt-6 border-t border-[#d9d9d4]">
              {SPECS.map((spec) => (
                <div key={spec.name} className="grid gap-0.5 border-b border-[#d9d9d4] py-4 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:gap-6">
                  <dt className="text-[15px] text-[#575754]">{t(spec.name)}</dt>
                  <dd className="text-[15px] font-medium">{t(spec.value)}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <div className="mt-10 grid gap-4 md:mt-16 md:grid-cols-2 md:gap-6">
          {[
            { src: "/landing/display-v8.jpg", alt: "Close view of the module display showing core temperature and humidity" },
            { src: "/landing/table-v8.jpg", alt: "An Onio module beside four red onions, with full crates behind" },
          ].map((image) => (
            <Reveal key={image.src} className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-[#e6e6e2] md:rounded-[24px]">
              <Image src={image.src} alt={t(image.alt)} fill quality={90} sizes="(max-width: 768px) 100vw, 580px" className="object-cover object-[38%_60%]" />
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mt-24 bg-[#111111] text-white md:mt-40">
        <div className="relative aspect-[4/5] sm:aspect-[16/9] lg:aspect-[2/1]">
          <Image src="/landing/store-v8.jpg" alt={t("A store aisle with an Onio module on every stack of onions")} fill quality={90} sizes="100vw" className="object-cover" />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#111111] to-transparent" />
        </div>
        <div className={`${WRAP} relative -mt-16 pb-16 md:-mt-28 md:pb-28`}>
          <Reveal>
            <h2 className={`${H2} max-w-[16ch]`}>{t("It acts while the store is closed.")}</h2>
            <p className="mt-5 max-w-[54ch] text-[16px] leading-relaxed text-white/70 md:text-[18px]">
              {t("Connect your fans and cooling to the module. When a reading passes its limit, the module switches them on. The rules run on the module, so they keep working when the Wi-Fi is down.")}
            </p>
            <dl className="mt-10 grid border-t border-white/15 md:mt-14 md:grid-cols-3 md:gap-10">
              {RULES.map((rule) => (
                <div key={rule.when} className="border-b border-white/15 py-5 md:border-b-0 md:py-6">
                  <dt className="text-[15px] text-white/60">{t(rule.when)}</dt>
                  <dd className="mt-1 text-[18px] font-medium tracking-[-0.015em] md:text-[20px]">{t(rule.then)}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      <section id="how" className={`${WRAP} scroll-mt-20 pt-20 md:pt-36`}>
        <h2 className={H2}>{t("Running in three steps.")}</h2>
        <ol className="mt-10 grid gap-8 md:mt-16 md:grid-cols-3 md:gap-12">
          {STEPS.map((step, index) => (
            <li key={step.title} className="border-t border-[#141414] pt-5">
              <span className="font-display text-[15px] text-[#7a7a76]">{index + 1}</span>
              <h3 className="mt-6 text-[22px] font-medium tracking-[-0.02em] md:mt-10 md:text-[26px]">{t(step.title)}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#575754] md:text-[16px]">{t(step.body)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="faq" className={`${WRAP} scroll-mt-20 pt-24 md:pt-40`}>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-16">
          <div>
            <h2 className={H2}>{t("Questions")}</h2>
            <p className="mt-4 text-[15px] text-[#575754]">
              {t("Ask us anything else at")}{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-[#141414] underline underline-offset-4">
                {CONTACT_EMAIL}
              </a>
            </p>
          </div>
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
        </div>
      </section>

      <section className={`${WRAP} py-20 md:py-36`}>
        <div className="grid overflow-hidden rounded-[20px] bg-[#0b0b0c] text-white md:rounded-[28px] lg:grid-cols-2">
          <div className="flex flex-col justify-center px-6 py-12 md:px-14 md:py-20">
            <h2 className={H2}>{t("See it on your own onions.")}</h2>
            <p className="mt-5 max-w-[40ch] text-[16px] leading-relaxed text-white/70 md:text-[18px]">
              {t("Tell us how you store and how many stacks you have. We’ll show you the module and the app.")}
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
          <div className="relative min-h-[320px] lg:min-h-[520px]">
            <Image src="/landing/night-v8.jpg" alt={t("An Onio module and three red onions in low light")} fill quality={90} sizes="(max-width: 1024px) 100vw, 590px" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0b0b0c] to-transparent to-25% lg:bg-gradient-to-r lg:to-40%" />
          </div>
        </div>
      </section>
    </main>
  );
}

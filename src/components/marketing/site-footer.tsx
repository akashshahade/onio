"use client";

import Link from "next/link";

import { Logo, OnioWordmark } from "@/components/brand/logo";
import { CONTACT_EMAIL, copyrightLine } from "@/lib/site";
import { useT } from "@/lib/store";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/#product", label: "Product" },
      { href: "/#hardware", label: "Hardware" },
      { href: "/#how", label: "How it works" },
      { href: "/#faq", label: "FAQ" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/blog", label: "Blog" },
      { href: "/contact", label: "Contact" },
      { href: "/login", label: "Log in" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms of use" },
      { href: "/cookies", label: "Cookie policy" },
    ],
  },
] as const;

export function SiteFooter() {
  const t = useT();

  return (
    <footer className="overflow-hidden bg-[#111111] text-white">
      <div className="mx-auto grid max-w-[1180px] gap-8 px-4 pt-12 pb-8 sm:grid-cols-2 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,0.7fr))] md:gap-12 md:px-8 md:pt-16 md:pb-10">
        <div>
          <Link href="/" aria-label={t("Onio home")}>
            <Logo light />
          </Link>
          <p className="mt-4 max-w-[32ch] text-[14px] leading-relaxed text-white/60">
            {t("AI-powered monitoring for onion stores. Temperature, humidity and spoilage, on every stack.")}
          </p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="mt-4 inline-block text-[14px] font-medium text-white underline-offset-4 hover:underline">
            {CONTACT_EMAIL}
          </a>
        </div>
        {COLUMNS.map((column) => (
          <div key={column.title}>
            <p className="text-[13px] font-medium text-white">{t(column.title)}</p>
            <ul className="mt-3 space-y-2.5">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-[14px] text-white/55 transition-colors hover:text-white">
                    {t(link.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-[1180px] flex-col gap-2 px-4 pb-3 text-[12px] text-white/40 md:flex-row md:items-center md:justify-between md:px-8 md:text-[13px]">
        <p>{copyrightLine()}</p>
        <p className="text-[13px] font-semibold tracking-[-0.01em] text-white md:text-[14px]">{t("Made with ❤️ in India")}</p>
      </div>
      <div className="mx-auto max-w-[1180px] px-4 pt-3 md:px-8 md:pt-5">
        <OnioWordmark crop={0.78} className="pointer-events-none h-auto w-full translate-y-[-8px] text-white/[0.13] select-none" />
      </div>
    </footer>
  );
}

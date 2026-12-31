"use client";

import Link from "next/link";
import { useState } from "react";

import { Logo } from "@/components/brand/logo";
import { copyrightLine } from "@/lib/site";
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
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");

  function onSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@")) {
      setNote(t("Enter a valid email address."));
      return;
    }
    setNote(t("Thanks. We will write when there is a useful storage note."));
    setEmail("");
  }

  return (
    <footer className="overflow-hidden bg-[#111111] text-white">
      <div className="mx-auto grid max-w-[1180px] gap-8 px-4 pt-12 pb-8 sm:grid-cols-2 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,0.7fr))] md:gap-12 md:px-8 md:pt-16 md:pb-10">
        <div>
          <Link href="/" aria-label={t("Onio home")}>
            <Logo light />
          </Link>
          <p className="mt-4 max-w-[30ch] text-[14px] leading-relaxed text-white/60">
            {t("Monitoring for onion warehouses, with sensors on the containers that matter.")}
          </p>
          <form className="mt-5 flex max-w-[320px] items-center gap-2" onSubmit={onSubscribe}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("Work email")}
              className="h-10 min-w-0 flex-1 rounded-full border border-white/15 bg-white/5 px-4 text-[13px] text-white outline-none placeholder:text-white/35 focus:border-white/40"
            />
            <button type="submit" className="inline-flex h-10 shrink-0 items-center rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover">
              {t("Subscribe")}
            </button>
          </form>
          <p className="mt-2 text-[12px] text-white/40">{note || t("Storage notes for warehouse teams. No spam.")}</p>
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
        <p>{t("Made for onion stores and the teams who walk the floor.")}</p>
      </div>
      <div className="overflow-hidden pb-3 text-[clamp(72px,22vw,280px)] md:pb-4">
        <p
          aria-hidden="true"
          className="pointer-events-none h-[0.78em] -translate-y-1 select-none overflow-hidden text-center leading-none font-semibold tracking-[-0.08em] text-white/[0.08]"
        >
          onio
        </p>
      </div>
    </footer>
  );
}

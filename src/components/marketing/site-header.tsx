"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/shell/language-switcher";
import { accountFromUser } from "@/lib/account";
import { useT } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";

const NAV = [
  { href: "/#product", label: "Product" },
  { href: "/#hardware", label: "Hardware" },
  { href: "/#how", label: "How it works" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
] as const;

export function SiteHeader() {
  const t = useT();
  const [appHref, setAppHref] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      setAppHref(accountFromUser(data.user).onboarded ? "/app" : "/onboarding");
    });
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-[#f6f6f4]/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1180px] items-center gap-2 px-4 md:h-[72px] md:gap-3 md:px-8">
        <Link href="/" aria-label={t("Onio home")}>
          <Logo size="sm" className="md:hidden" />
          <span className="hidden md:inline-flex">
            <Logo />
          </span>
        </Link>
        <nav className="mx-auto hidden items-center gap-1 rounded-full border border-[#e2e2dd] bg-white/80 p-1 text-[13.5px] text-[#3f3f46] lg:flex">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-full px-3 py-1.5 transition-colors hover:bg-[#f6f6f4] hover:text-[#141414]">
              {t(item.label)}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <LanguageSwitcher />
          {appHref ? (
            <Link href={appHref} className="inline-flex h-9 items-center rounded-full bg-[#141414] px-3 text-[12px] font-medium text-white hover:bg-[#2a2a2a] md:h-10 md:px-4 md:text-[13px]">
              {t("Open warehouse")}
            </Link>
          ) : (
            <>
              <Link href="/login" className="hidden h-10 items-center rounded-full px-3 text-[13px] font-medium hover:bg-white sm:inline-flex">
                {t("Log in")}
              </Link>
              <Link href="/contact" className="hidden h-10 items-center rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover md:inline-flex">
                {t("Book a demo")}
              </Link>
              <Link href="/signup" className="inline-flex h-9 items-center rounded-full bg-[#141414] px-3 text-[12px] font-medium text-white hover:bg-[#2a2a2a] md:h-10 md:px-4 md:text-[13px]">
                {t("Get started")}
              </Link>
            </>
          )}
          <button
            type="button"
            className="inline-flex size-9 items-center justify-center rounded-full border border-[#e2e2dd] bg-white md:size-10 lg:hidden"
            aria-expanded={open}
            aria-label={open ? t("Close menu") : t("Open menu")}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-[#e2e2dd] bg-[#f6f6f4] px-4 py-3 lg:hidden">
          <div className="mx-auto flex max-w-[1180px] flex-col gap-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-xl px-3 py-2.5 text-[15px] font-medium hover:bg-white"
                onClick={() => setOpen(false)}
              >
                {t(item.label)}
              </Link>
            ))}
            {!appHref && (
              <>
                <Link href="/contact" className="rounded-xl px-3 py-2.5 text-[15px] font-medium hover:bg-white" onClick={() => setOpen(false)}>
                  {t("Book a demo")}
                </Link>
                <Link href="/login" className="rounded-xl px-3 py-2.5 text-[15px] font-medium hover:bg-white" onClick={() => setOpen(false)}>
                  {t("Log in")}
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

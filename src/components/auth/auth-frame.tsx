"use client";

import Link from "next/link";

import { LanguageSwitcher } from "@/components/shell/language-switcher";
import { useT } from "@/lib/store";

export function AuthFrame({
  title,
  description,
  children,
  footer,
  switchHref,
  switchLabel,
  switchAction,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  switchHref?: string;
  switchLabel?: string;
  switchAction?: string;
}) {
  const t = useT();
  return (
    <div className="bg-white px-3 py-6 md:px-5 md:py-10">
      <div className="mx-auto flex min-h-[640px] max-w-[1120px] overflow-hidden rounded-[24px] border border-[#e7ebe8] bg-white">
        <aside className="relative hidden w-[42%] shrink-0 p-3 min-[840px]:block">
          <div className="relative flex h-full min-h-[616px] flex-col overflow-hidden rounded-[18px] px-8 py-8">
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#f3fbf6_0%,#d4f0e2_34%,#7dceb0_68%,#1d6b4a_100%)]" />

            <div className="relative">
              <p className="text-[12px] font-medium tracking-[0.12em] text-[#1d4d38]/75 uppercase">{t("Smart onion storage")}</p>
              <h2 className="mt-5 max-w-[14ch] text-[30px] font-semibold leading-[1.15] tracking-[-0.04em] text-[#123528]">
                {t("See which containers need attention.")}
              </h2>
              <p className="mt-4 max-w-[30ch] text-[14.5px] leading-relaxed text-[#1d4d38]/80">
                {t("Check temperature, humidity and smell for every onion store.")}
              </p>
            </div>
          </div>
        </aside>

        <section className="relative flex min-w-0 flex-1 flex-col px-5 py-5 md:px-10 md:py-7">
          <header className="flex items-center justify-between gap-3">
            <Link href="/" className="text-[13px] font-medium text-muted-foreground transition-colors hover:text-ink">
              {t("Back to home")}
            </Link>
            {switchHref && switchAction && (
              <p className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
                <span className="hidden sm:inline">{switchLabel}</span>
                <Link href={switchHref} className="rounded-full border border-[#e6e6e4] px-3 py-1.5 text-[12.5px] font-medium text-ink transition-colors hover:bg-[#f7f7f5]">
                  {switchAction}
                </Link>
              </p>
            )}
          </header>

          <main className="flex flex-1 items-center justify-center py-10">
            <div className="w-full max-w-[360px]">
              <div className="mb-7">
                <h1 className="text-[28px] font-semibold tracking-[-0.04em] text-ink">{title}</h1>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{description}</p>
              </div>
              {children}
              {footer && <div className="mt-5 text-center text-[13px] text-muted-foreground">{footer}</div>}
            </div>
          </main>

          <div className="flex items-center justify-end">
            <LanguageSwitcher compact />
          </div>
        </section>
      </div>
    </div>
  );
}

"use client";

import { Check, Languages } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { LANGS } from "@/lib/i18n";
import { actions, useKosha, useT } from "@/lib/store";

export function LanguageSwitcher({ compact }: { compact?: boolean }) {
  const s = useKosha();
  const t = useT();
  const lang = s?.lang ?? "en";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5 px-2.5 text-muted-foreground" aria-label={t("Change language")}>
          <Languages />
          {!compact && <span className="hidden text-[12.5px] md:inline">{LANGS.find((l) => l.id === lang)?.native}</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t("Language")}</DropdownMenuLabel>
        {LANGS.map((l) => (
          <DropdownMenuItem key={l.id} onSelect={() => actions.setLang(l.id)}>
            <span className="flex-1">{l.native}</span>
            <span className="text-[12px] text-subtle">{l.label}</span>
            {l.id === lang && <Check className="text-primary-strong" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

"use client";

import { useState } from "react";
import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/store";
import { cn } from "@/lib/utils";

export function SecretInput({ id, value, onChange, className }: { id: string; value: string; onChange: (v: string) => void; className?: string }) {
  const t = useT();
  const [show, setShow] = useState(false);
  return (
    <div className={cn("relative", className)}>
      <Input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="new-password"
        className="pr-10 font-mono text-[12.5px]"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        className="absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground"
        aria-label={show ? t("Hide") : t("Show")}
        onClick={() => setShow((v) => !v)}
      >
        {show ? <EyeOff /> : <Eye />}
      </Button>
    </div>
  );
}

export function CopyField({ value, display, label }: { value: string; display?: string; label: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const name = t(label);
  return (
    <div className="flex h-9 items-center gap-2 rounded-lg border border-input bg-muted/40 pl-3 pr-1 shadow-xs">
      <code className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-ink">{display ?? value}</code>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={t("Copy {label}", { label: name })}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            toast.success(t("{label} copied", { label: name }));
            setTimeout(() => setCopied(false), 1500);
          } catch {
            toast.error(t("Couldn't copy. Select the text and copy it manually."));
          }
        }}
      >
        {copied ? <Check className="text-success" /> : <Copy />}
      </Button>
    </div>
  );
}

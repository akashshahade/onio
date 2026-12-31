"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { Input } from "@/components/ui/input";
import { useT } from "@/lib/store";
import { cn } from "@/lib/utils";

export function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  className,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  className?: string;
}) {
  const t = useT();
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn("h-11 rounded-xl border-[#e4e4e2] bg-[#fafafa] pr-11 shadow-none", className)}
      />
      <button
        type="button"
        className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-ink"
        onClick={() => setVisible((open) => !open)}
        aria-label={visible ? t("Hide password") : t("Show password")}
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

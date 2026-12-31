"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useAccount } from "@/components/auth/account-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { storagePhrase, type StorageType } from "@/lib/account";
import { useT } from "@/lib/store";
import { cn } from "@/lib/utils";

const STEPS = ["About you", "Your warehouse", "Review"] as const;

export default function OnboardingPage() {
  const t = useT();
  const router = useRouter();
  const { account, email, save } = useAccount();
  const [step, setStep] = useState(0);
  const [pending, setPending] = useState(false);
  const [fullName, setFullName] = useState(account.fullName);
  const [phone, setPhone] = useState(account.phone);
  const [warehouse, setWarehouse] = useState(account.warehouse);

  async function finish() {
    setPending(true);
    const result = await save({
      fullName,
      phone,
      warehouse: { name: warehouse.name.trim(), location: warehouse.location.trim(), storage: warehouse.storage },
      onboarded: true,
    });
    setPending(false);
    if (result.error) {
      toast.error(t("Could not save your account. Try again."));
      return;
    }
    router.push("/app");
    router.refresh();
  }

  function next() {
    if (step === 0 && fullName.trim().length < 2) return toast.error(t("Enter your name to continue."));
    if (step === 1 && (warehouse.name.trim().length < 2 || warehouse.location.trim().length < 2)) {
      return toast.error(t("Enter a warehouse name and location to continue."));
    }
    if (step === 2) return void finish();
    setStep((value) => value + 1);
  }

  return (
    <div className="flex min-h-dvh items-start justify-center bg-canvas px-4 py-10 md:items-center">
      <div className="w-full max-w-[520px]">
        <p className="text-[12.5px] font-medium text-primary-strong">{t("Step {n} of {total}", { n: step + 1, total: STEPS.length })}</p>
        <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.03em] text-ink">{t("Set up your warehouse")}</h1>
        <p className="mt-1.5 text-[13.5px] text-muted-foreground">{t("A few details, then you can open the dashboard.")}</p>

        <div className="mt-5 flex gap-2">
          {STEPS.map((label, index) => (
            <div key={label} className="min-w-0 flex-1">
              <div className={cn("h-1 rounded-full", index <= step ? "bg-primary" : "bg-muted")} />
              <p className={cn("mt-2 truncate text-[12px]", index === step ? "font-medium text-ink" : "text-muted-foreground")}>{t(label)}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border bg-card p-5 shadow-xs md:p-6">
          {step === 0 && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="full-name">{t("Full name")}</Label>
                <Input id="full-name" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">{t("Phone")}</Label>
                <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
                <p className="text-[12.5px] text-muted-foreground">{t("Optional. Used when the team needs to reach you.")}</p>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="warehouse-name">{t("Warehouse name")}</Label>
                <Input id="warehouse-name" value={warehouse.name} onChange={(e) => setWarehouse({ ...warehouse, name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="warehouse-location">{t("City or address")}</Label>
                <Input id="warehouse-location" value={warehouse.location} onChange={(e) => setWarehouse({ ...warehouse, location: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>{t("Storage type")}</Label>
                <Select value={warehouse.storage} onValueChange={(value) => setWarehouse({ ...warehouse, storage: value as StorageType })}>
                  <SelectTrigger className="w-full" aria-label={t("Storage type")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ambient">{t("Ambient, naturally ventilated")}</SelectItem>
                    <SelectItem value="forced">{t("Ambient, forced ventilation")}</SelectItem>
                    <SelectItem value="cold">{t("Cold storage, 0–4 °C")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {step === 2 && (
            <dl className="divide-y text-[13.5px]">
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted-foreground">{t("Full name")}</dt>
                <dd className="text-right text-ink">{fullName}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted-foreground">{t("Email")}</dt>
                <dd className="truncate text-right text-ink">{email}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted-foreground">{t("Warehouse name")}</dt>
                <dd className="text-right text-ink">{warehouse.name}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted-foreground">{t("Location")}</dt>
                <dd className="text-right text-ink">{warehouse.location}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted-foreground">{t("Storage type")}</dt>
                <dd className="text-right text-ink">{t(storagePhrase(warehouse.storage))}</dd>
              </div>
            </dl>
          )}

          <div className="mt-6 flex justify-between gap-2">
            <Button type="button" variant="outline" disabled={step === 0 || pending} onClick={() => setStep((value) => value - 1)}>
              {t("Back")}
            </Button>
            <Button type="button" disabled={pending} onClick={next}>
              {pending ? t("Saving…") : step === 2 ? t("Open warehouse") : t("Continue")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

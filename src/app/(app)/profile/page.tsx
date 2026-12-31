"use client";

import { useState } from "react";
import { toast } from "sonner";

import { useAccount } from "@/components/auth/account-provider";
import { FieldRow, PageContainer, PageHeader, Section } from "@/components/shell/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { initials } from "@/lib/account";
import { useT } from "@/lib/store";

export default function ProfilePage() {
  const t = useT();
  const { account, email, save, signOut } = useAccount();
  const [fullName, setFullName] = useState(account.fullName);
  const [phone, setPhone] = useState(account.phone);
  const [pending, setPending] = useState(false);

  async function onSave() {
    if (fullName.trim().length < 2) return toast.error(t("Enter your name to continue."));
    setPending(true);
    const result = await save({ fullName, phone });
    setPending(false);
    if (result.error) return toast.error(t("Could not save your account. Try again."));
    toast.success(t("Profile saved"));
  }

  return (
    <PageContainer className="max-w-[760px]">
      <PageHeader title={t("Profile")} description={t("Your name, contact details and the account you sign in with.")} />
      <Section title={t("Profile")}>
        <div className="flex items-center gap-3 px-5 py-4 md:px-6">
          <span className="flex size-11 items-center justify-center rounded-full bg-ink text-[13px] font-semibold text-white">{initials(account.fullName || email)}</span>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-medium text-ink">{account.fullName || email}</p>
            <p className="truncate text-[12.5px] text-muted-foreground">{email}</p>
          </div>
        </div>
        <FieldRow label={t("Full name")} htmlFor="profile-name">
          <Input id="profile-name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="max-w-sm" />
        </FieldRow>
        <FieldRow label={t("Phone")} htmlFor="profile-phone" help={t("Optional. Used when the team needs to reach you.")}>
          <Input id="profile-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="max-w-sm" />
        </FieldRow>
        <FieldRow label={t("Email")}>
          <p className="flex h-9 items-center text-[13px] text-ink">{email}</p>
        </FieldRow>
        <div className="flex flex-wrap gap-2 px-5 py-4 md:px-6">
          <Button onClick={onSave} disabled={pending}>
            {pending ? t("Saving…") : t("Save changes")}
          </Button>
          <Button variant="outline" onClick={() => void signOut()}>
            {t("Sign out")}
          </Button>
        </div>
      </Section>
    </PageContainer>
  );
}

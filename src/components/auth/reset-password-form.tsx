"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthFrame } from "@/components/auth/auth-frame";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { accountFromUser } from "@/lib/account";
import { useT } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";

export function ResetPasswordForm() {
  const t = useT();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError(t("Enter a password of at least 8 characters."));
      return;
    }
    if (password !== confirm) {
      setError(t("Passwords do not match."));
      return;
    }
    setPending(true);
    setError("");
    const supabase = createClient();
    const { data: sessionData } = await supabase.auth.getUser();
    if (!sessionData.user) {
      setPending(false);
      setError(t("Open the reset link from your email, then set a new password."));
      return;
    }
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setPending(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    const account = accountFromUser(sessionData.user);
    router.push(account.onboarded ? "/app" : "/onboarding");
    router.refresh();
  }

  return (
    <AuthFrame title={t("Set a new password")} description={t("Choose a password you have not used here before.")} switchHref="/login" switchAction={t("Sign in")}>
      <form className="space-y-3.5" onSubmit={onSubmit}>
        <div className="space-y-1.5">
          <Label htmlFor="new-password" className="text-[12.5px] text-muted-foreground">
            {t("New password")}
          </Label>
          <PasswordInput id="new-password" autoComplete="new-password" value={password} onChange={setPassword} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm-password" className="text-[12.5px] text-muted-foreground">
            {t("Confirm password")}
          </Label>
          <PasswordInput id="confirm-password" autoComplete="new-password" value={confirm} onChange={setConfirm} />
        </div>
        {error && <p className="text-[12.5px] text-destructive">{error}</p>}
        <Button type="submit" variant="ink" className="h-11 w-full rounded-xl" disabled={pending}>
          {pending ? t("Saving…") : t("Update password")}
        </Button>
      </form>
    </AuthFrame>
  );
}

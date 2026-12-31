"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthFrame } from "@/components/auth/auth-frame";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { accountFromUser } from "@/lib/account";
import { useT } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";

type Mode = "reset" | "link";

export function ForgotPasswordForm({ mode }: { mode: Mode }) {
  const t = useT();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function send() {
    if (!email.trim()) {
      setError(t("Enter your email."));
      return;
    }
    setPending(true);
    setError("");
    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/callback?next=${mode === "reset" ? "/reset-password" : "/app"}`;
    const result =
      mode === "reset"
        ? await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo })
        : await supabase.auth.signInWithOtp({
            email: email.trim(),
            options: { shouldCreateUser: false, emailRedirectTo: redirectTo },
          });
    setPending(false);
    if (result.error) {
      setError(result.error.message);
      return;
    }
    setSent(true);
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    if (code.trim().length < 6) {
      setError(t("Enter the 6-digit code from your email."));
      return;
    }
    if (mode === "reset" && (password.length < 8 || password !== confirm)) {
      setError(password.length < 8 ? t("Enter a password of at least 8 characters.") : t("Passwords do not match."));
      return;
    }
    setPending(true);
    setError("");
    const supabase = createClient();
    const { data, error: verifyError } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: mode === "reset" ? "recovery" : "email",
    });
    if (verifyError || !data.user) {
      setPending(false);
      setError(t("That code is incorrect or has expired."));
      return;
    }
    if (mode === "reset") {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      setPending(false);
      if (updateError) {
        setError(updateError.message);
        return;
      }
    } else {
      setPending(false);
    }
    const account = accountFromUser(data.user);
    router.push(account.onboarded ? "/app" : "/onboarding");
    router.refresh();
  }

  if (sent) {
    return (
      <AuthFrame
        title={t("Check your email")}
        description={
          mode === "reset"
            ? t("We sent a reset link and code to {email}.", { email: email.trim() })
            : t("We sent a sign-in link and code to {email}.", { email: email.trim() })
        }
        switchHref="/login"
        switchAction={t("Sign in")}
      >
        <form className="space-y-3.5" onSubmit={verifyCode}>
          <div className="space-y-1.5">
            <Label htmlFor="code" className="text-[12.5px] text-muted-foreground">
              {t("Email code")}
            </Label>
            <Input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="h-11 rounded-xl border-[#e4e4e2] bg-[#fafafa] shadow-none"
            />
          </div>
          {mode === "reset" && (
            <>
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
            </>
          )}
          {error && <p className="text-[12.5px] text-destructive">{error}</p>}
          <Button type="submit" variant="ink" className="h-11 w-full rounded-xl" disabled={pending}>
            {pending ? t("Saving…") : mode === "reset" ? t("Update password") : t("Sign in")}
          </Button>
          <Button type="button" variant="ghost" className="h-11 w-full rounded-xl" onClick={() => void send()} disabled={pending}>
            {t("Send again")}
          </Button>
        </form>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame
      title={mode === "reset" ? t("Forgot password") : t("Sign in with email")}
      description={
        mode === "reset"
          ? t("Enter your email and we will send a reset link and a code.")
          : t("Enter your email and we will send a sign-in link and a code.")
      }
      switchHref="/login"
      switchAction={t("Sign in")}
    >
      <form
        className="space-y-3.5"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-[12.5px] text-muted-foreground">
            {t("Email")}
          </Label>
          <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 rounded-xl border-[#e4e4e2] bg-[#fafafa] shadow-none" />
        </div>
        {error && <p className="text-[12.5px] text-destructive">{error}</p>}
        <Button type="submit" variant="ink" className="h-11 w-full rounded-xl" disabled={pending}>
          {pending ? t("Saving…") : mode === "reset" ? t("Send reset email") : t("Send sign-in email")}
        </Button>
        <p className="text-center text-[12.5px] text-muted-foreground">
          {mode === "reset" ? (
            <Link href="/forgot-password?mode=link" className="hover:text-ink">
              {t("Email me a sign-in link")}
            </Link>
          ) : (
            <Link href="/forgot-password" className="hover:text-ink">
              {t("Forgot password?")}
            </Link>
          )}
        </p>
      </form>
    </AuthFrame>
  );
}

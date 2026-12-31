"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthFrame } from "@/components/auth/auth-frame";
import { GoogleButton } from "@/components/auth/google-button";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { accountFromUser } from "@/lib/account";
import { useT } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";

const DEMO_EMAIL = "akash.workmail96@gmail.com";
const DEMO_PASSWORD = "dev123";

function safeNext(next?: string) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  return next;
}

export function LoginForm({ next, confirmError }: { next?: string; confirmError?: boolean }) {
  const t = useT();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(confirmError ? t("Confirm your email before signing in. Check your inbox for the link.") : "");
  const [pending, setPending] = useState(false);

  async function signIn(nextEmail: string, nextPassword: string) {
    if (!nextEmail.trim() || !nextPassword) {
      setError(t("Enter your email and password."));
      return;
    }
    setPending(true);
    setError("");
    const supabase = createClient();
    const { data, error: signError } = await supabase.auth.signInWithPassword({ email: nextEmail.trim(), password: nextPassword });
    setPending(false);
    if (signError || !data.user) {
      const message = signError?.message ?? "";
      setError(message.toLowerCase().includes("confirm") ? t("Confirm your email before signing in. Check your inbox for the link.") : t("Email or password is incorrect."));
      return;
    }
    const account = accountFromUser(data.user);
    const destination = account.onboarded ? (safeNext(next) ?? "/app") : "/onboarding";
    router.push(destination);
    router.refresh();
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    await signIn(email, password);
  }

  async function onDemo() {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    await signIn(DEMO_EMAIL, DEMO_PASSWORD);
  }

  return (
    <AuthFrame
      title={t("Welcome back")}
      description={t("Sign in to see your warehouse containers.")}
      switchHref="/signup"
      switchLabel={t("Don't have an account?")}
      switchAction={t("Sign up")}
    >
      <div className="space-y-4">
        <GoogleButton next={safeNext(next) ?? undefined} />
        <div className="flex items-center gap-3 text-[11.5px] tracking-[0.08em] text-subtle uppercase">
          <span className="h-px flex-1 bg-[#eceae6]" />
          {t("or")}
          <span className="h-px flex-1 bg-[#eceae6]" />
        </div>
        <form className="space-y-3.5" onSubmit={onSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-[12.5px] text-muted-foreground">
              {t("Email")}
            </Label>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 rounded-xl border-[#e4e4e2] bg-[#fafafa] shadow-none" />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="password" className="text-[12.5px] text-muted-foreground">
                {t("Password")}
              </Label>
              <Link href="/forgot-password" className="text-[12.5px] text-muted-foreground transition-colors hover:text-ink">
                {t("Forgot password?")}
              </Link>
            </div>
            <PasswordInput id="password" autoComplete="current-password" value={password} onChange={setPassword} />
          </div>
          {error && <p className="text-[12.5px] text-destructive">{error}</p>}
          <Button type="submit" variant="ink" className="mt-1 h-11 w-full rounded-xl text-[13.5px]" disabled={pending}>
            {pending ? t("Saving…") : t("Sign in")}
          </Button>
        </form>
        <Button type="button" variant="outline" className="h-11 w-full rounded-xl text-[13.5px]" disabled={pending} onClick={() => void onDemo()}>
          {t("Sign in with demo account")}
        </Button>
        <p className="text-center text-[12.5px] text-muted-foreground">
          <Link href="/forgot-password?mode=link" className="transition-colors hover:text-ink">
            {t("Email me a sign-in link")}
          </Link>
        </p>
      </div>
    </AuthFrame>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { AuthFrame } from "@/components/auth/auth-frame";
import { GoogleButton } from "@/components/auth/google-button";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";

export function SignupForm() {
  const t = useT();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2 || !email.trim() || password.length < 8) {
      setError(t("Enter your name, email and a password of at least 8 characters."));
      return;
    }
    if (password !== confirm) {
      setError(t("Passwords do not match."));
      return;
    }
    setPending(true);
    setError("");
    const supabase = createClient();
    const { data, error: signError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: name.trim(), onboarded: false },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setPending(false);
    if (signError) {
      const message = signError.message.toLowerCase();
      setError(message.includes("invalid") ? t("Enter a valid email address.") : signError.message);
      return;
    }
    if (data.session) {
      router.push("/onboarding");
      router.refresh();
      return;
    }
    setSentTo(email.trim());
  }

  async function resend() {
    if (!sentTo) return;
    const supabase = createClient();
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: sentTo,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (resendError) toast.error(resendError.message);
    else toast.success(t("Confirmation sent again."));
  }

  if (sentTo) {
    return (
      <AuthFrame
        title={t("Check your email")}
        description={t("We sent a confirmation link to {email}. Open it to finish creating your account.", { email: sentTo })}
        switchHref="/login"
        switchLabel={t("Already have an account?")}
        switchAction={t("Sign in")}
      >
        <div className="space-y-3">
          <Button className="h-11 w-full rounded-xl" variant="outline" onClick={resend}>
            {t("Resend confirmation")}
          </Button>
          <Button asChild className="h-11 w-full rounded-xl" variant="ghost">
            <Link href="/login">{t("Back to sign in")}</Link>
          </Button>
        </div>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame
      title={t("Create your account")}
      description={t("Start with your name and a password. You will set up the warehouse next.")}
      switchHref="/login"
      switchLabel={t("Already have an account?")}
      switchAction={t("Sign in")}
    >
      <div className="space-y-4">
        <GoogleButton />
        <div className="flex items-center gap-3 text-[11.5px] tracking-[0.08em] text-subtle uppercase">
          <span className="h-px flex-1 bg-[#eceae6]" />
          {t("or")}
          <span className="h-px flex-1 bg-[#eceae6]" />
        </div>
        <form className="space-y-3.5" onSubmit={onSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-[12.5px] text-muted-foreground">
              {t("Full name")}
            </Label>
            <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="h-11 rounded-xl border-[#e4e4e2] bg-[#fafafa] shadow-none" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-[12.5px] text-muted-foreground">
              {t("Email")}
            </Label>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 rounded-xl border-[#e4e4e2] bg-[#fafafa] shadow-none" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-[12.5px] text-muted-foreground">
              {t("Password")}
            </Label>
            <PasswordInput id="password" autoComplete="new-password" value={password} onChange={setPassword} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm" className="text-[12.5px] text-muted-foreground">
              {t("Confirm password")}
            </Label>
            <PasswordInput id="confirm" autoComplete="new-password" value={confirm} onChange={setConfirm} />
          </div>
          {error && <p className="text-[12.5px] text-destructive">{error}</p>}
          <Button type="submit" variant="ink" className="mt-1 h-11 w-full rounded-xl text-[13.5px]" disabled={pending}>
            {pending ? t("Saving…") : t("Create account")}
          </Button>
        </form>
      </div>
    </AuthFrame>
  );
}

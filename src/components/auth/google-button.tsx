"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useT } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7Z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1C3.4 21.3 7.4 24 12 24Z" />
      <path fill="#FBBC05" d="M5.4 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.6.4-2.4V6.5H1.4C.5 8.2 0 10 0 12s.5 3.8 1.4 5.5l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.4 0 3.4 2.7 1.4 6.5l4 3.1C6.3 6.8 8.9 4.8 12 4.8Z" />
    </svg>
  );
}

export function GoogleButton({ next }: { next?: string }) {
  const t = useT();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onClick() {
    setPending(true);
    setError("");
    try {
      const settings = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      }).then((res) => res.json() as Promise<{ external?: { google?: boolean } }>);
      if (!settings.external?.google) {
        setPending(false);
        setError(t("Google sign-in is not available yet."));
        return;
      }
    } catch {
      setPending(false);
      setError(t("Google sign-in is not available yet."));
      return;
    }
    const supabase = createClient();
    const redirect = new URL("/auth/callback", window.location.origin);
    if (next) redirect.searchParams.set("next", next);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirect.toString() },
    });
    if (oauthError) {
      setPending(false);
      setError(t("Google sign-in is not available yet."));
    }
  }

  return (
    <div className="space-y-2">
      <Button type="button" variant="outline" className="h-11 w-full rounded-xl border-[#e4e4e2] bg-white text-[13.5px] shadow-none" disabled={pending} onClick={() => void onClick()}>
        <GoogleMark />
        {pending ? t("Saving…") : t("Continue with Google")}
      </Button>
      {error && <p className="text-[12.5px] text-destructive">{error}</p>}
    </div>
  );
}

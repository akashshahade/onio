"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { normalizeAccount, toMetadata, type Account } from "@/lib/account";
import { actions } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";

interface AccountContextValue {
  email: string;
  account: Account;
  save: (patch: Partial<Account>) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}

const AccountContext = createContext<AccountContextValue | null>(null);

export function AccountProvider({
  email,
  initial,
  children,
}: {
  email: string;
  initial: Account;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [account, setAccount] = useState(initial);

  useEffect(() => {
    actions.setLang(initial.lang);
  }, [initial.lang]);

  const value = useMemo<AccountContextValue>(
    () => ({
      email,
      account,
      async save(patch) {
        const next = normalizeAccount({ ...account, ...patch }, email);
        const supabase = createClient();
        const { error } = await supabase.auth.updateUser({ data: toMetadata(next) });
        if (error) return { error: error.message };
        setAccount(next);
        actions.setLang(next.lang);
        return {};
      },
      async signOut() {
        const supabase = createClient();
        await supabase.auth.signOut();
        router.push("/");
        router.refresh();
      },
    }),
    [account, email, router],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error("useAccount must be used inside AccountProvider");
  return value;
}

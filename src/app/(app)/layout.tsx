import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AccountProvider } from "@/components/auth/account-provider";
import { AppShell } from "@/components/shell/app-shell";
import { accountFromUser } from "@/lib/account";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");

  const account = accountFromUser(data.user);
  const pathname = (await headers()).get("x-onio-path") ?? "";
  if (!account.onboarded && pathname !== "/onboarding") redirect("/onboarding");
  if (account.onboarded && pathname === "/onboarding") redirect("/app");

  return (
    <AccountProvider email={data.user.email ?? ""} initial={account}>
      {pathname === "/onboarding" ? children : <AppShell>{children}</AppShell>}
    </AccountProvider>
  );
}

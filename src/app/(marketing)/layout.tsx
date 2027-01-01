import { Outfit } from "next/font/google";

import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

/** Geometric headings, drawn from the same circles as the onio lettering. */
const display = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${display.variable} marketing min-h-dvh overflow-x-clip bg-[#f6f6f4]`}>
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  );
}

import type { Metadata } from "next";

import { LegalPage } from "@/components/marketing/legal-page";
import { getLegal } from "@/content/legal";

const doc = getLegal("cookies")!;

export const metadata: Metadata = {
  title: doc.title,
  description: doc.description,
  alternates: { canonical: "/cookies" },
};

export default function CookiesPage() {
  return <LegalPage slug="cookies" />;
}

import type { Metadata } from "next";

import { LegalPage } from "@/components/marketing/legal-page";
import { getLegal } from "@/content/legal";

const doc = getLegal("privacy")!;

export const metadata: Metadata = {
  title: doc.title,
  description: doc.description,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <LegalPage slug="privacy" />;
}

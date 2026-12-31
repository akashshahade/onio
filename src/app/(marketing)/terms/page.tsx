import type { Metadata } from "next";

import { LegalPage } from "@/components/marketing/legal-page";
import { getLegal } from "@/content/legal";

const doc = getLegal("terms")!;

export const metadata: Metadata = {
  title: doc.title,
  description: doc.description,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <LegalPage slug="terms" />;
}

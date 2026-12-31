import type { Metadata } from "next";

import { ContactForm } from "@/components/marketing/contact-form";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Book an Onio demo or write to the team about onion storage monitoring.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <main className="relative overflow-hidden bg-[#f6f5f1] px-4 py-14 md:px-8 md:py-20">
      <div className="pointer-events-none absolute inset-0 bg-landing-grid opacity-60" />
      <div className="relative mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div>
          <p className="text-[13px] font-medium tracking-[0.16em] text-primary-strong uppercase">Contact</p>
          <h1 className="mt-4 max-w-[12ch] text-[32px] leading-[1.02] font-semibold tracking-[-0.05em] text-[#141414] md:text-[64px]">
            Book a demo for the store.
          </h1>
          <p className="mt-5 max-w-[42ch] text-[16px] leading-relaxed text-[#5c5c57]">
            Tell us how the warehouse is laid out. We will walk through container tracking, alerts, and the module on a live store screen.
          </p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="mt-6 inline-block text-[15px] font-medium text-[#141414] hover:underline">
            {CONTACT_EMAIL}
          </a>
        </div>
        <ContactForm />
      </div>
    </main>
  );
}

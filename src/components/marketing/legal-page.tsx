import { notFound } from "next/navigation";

import { getLegal } from "@/content/legal";

export function LegalPage({ slug }: { slug: string }) {
  const doc = getLegal(slug);
  if (!doc) notFound();

  return (
    <main className="relative overflow-hidden bg-[#f6f5f1] px-4 py-14 md:px-8 md:py-20">
      <div className="pointer-events-none absolute inset-0 bg-landing-grid opacity-60" />
      <div className="relative mx-auto max-w-[760px]">
        <p className="text-[13px] font-medium tracking-[0.16em] text-primary-strong uppercase">Legal</p>
        <h1 className="mt-4 text-[32px] leading-[1.02] font-semibold tracking-[-0.05em] text-[#141414] md:text-[56px]">{doc.title}</h1>
        <p className="mt-3 text-[13px] text-[#8a877e]">Updated {doc.updated}</p>
        <div className="mt-10 space-y-8 rounded-[28px] border border-[#e4e0d6] bg-white p-6 md:p-10">
          {doc.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-[20px] font-semibold tracking-[-0.03em] text-[#141414]">{section.heading}</h2>
              <div className="mt-3 space-y-3 text-[15px] leading-[1.7] text-[#3f3f3a]">
                {section.body.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

"use client";

import { useT } from "@/lib/store";

const REVIEWS = [
  {
    quote: "The rot stayed in one crate. The rest of the lot went to market, and we did not lose the row.",
    name: "Ramesh Patil",
    role: "Store owner",
    place: "Nagpur, Maharashtra",
    outcome: "Rot contained",
    tone: "light",
    lang: "en",
  },
  {
    quote: "गोदामाला वास येण्याआधीच पकडलं. नुकसान छोटं राहिलं, सकाळीच थांबवलं.",
    name: "Sunita Jadhav",
    role: "Farmer",
    place: "Nashik, Maharashtra",
    outcome: "Caught early",
    tone: "green",
    lang: "mr",
  },
  {
    quote: "Healthy stacks stayed closed. We only opened the one that was turning, and the lot held.",
    name: "Vijay Shinde",
    role: "Warehouse supervisor",
    place: "Pune, Maharashtra",
    outcome: "Loss kept small",
    tone: "light",
    lang: "en",
  },
  {
    quote: "पिछले साल एक खराब प्याज पूरी कतार ले जाता था। इस बार नुकसान उसी क्रेट तक रुका।",
    name: "Meena Devi",
    role: "Farmer",
    place: "Patna, Bihar",
    outcome: "Row saved",
    tone: "dark",
    lang: "hi",
  },
  {
    quote: "સડ એક ક્રેટમાં જ રહી. બાકીનો માલ બજારમાં ગયો, અને પંક્તિ બચી.",
    name: "Prakash Patel",
    role: "Store owner",
    place: "Rajkot, Gujarat",
    outcome: "Stack saved",
    tone: "light",
    lang: "gu",
  },
  {
    quote: "पहले सड़न बहुत देर से मिलती थी। अब फैलने से पहले रोक लेते हैं, माल ज़्यादा बचता है।",
    name: "Anil Yadav",
    role: "Farmer",
    place: "Indore, Madhya Pradesh",
    outcome: "Spread stopped",
    tone: "green",
    lang: "hi",
  },
  {
    quote: "The store stayed clean through the night. We opened only what needed a look, and the rest was fine.",
    name: "Lakshmi Naik",
    role: "Shift lead",
    place: "Hubballi, Karnataka",
    outcome: "Store held",
    tone: "light",
    lang: "en",
  },
  {
    quote: "The onions we sold were still firm. The bad crate never reached the buyer.",
    name: "Mahendra Singh",
    role: "Farmer",
    place: "Alwar, Rajasthan",
    outcome: "Lot sold clean",
    tone: "dark",
    lang: "en",
  },
] as const;

const TONE = {
  light: {
    card: "border-[#e4e4de] bg-white text-[#141414]",
    quote: "text-[#1d1d1b]",
    mark: "text-[#3ecf8e]",
    meta: "text-[#6b6b66]",
    chip: "bg-[#ecfaf3] text-[#118452]",
    avatar: "bg-[#ecfaf3] text-[#118452]",
  },
  green: {
    card: "border-[#cfe9da] bg-[#f3fbf6] text-[#141414]",
    quote: "text-[#1d1d1b]",
    mark: "text-[#118452]",
    meta: "text-[#5d6b62]",
    chip: "bg-white text-[#118452]",
    avatar: "bg-white text-[#118452]",
  },
  dark: {
    card: "border-[#1b3a28] bg-[#143222] text-white",
    quote: "text-white",
    mark: "text-[#3ecf8e]",
    meta: "text-white/65",
    chip: "bg-white/10 text-[#9be7c0]",
    avatar: "bg-white/10 text-[#9be7c0]",
  },
} as const;

const QUOTE_FONT = {
  en: "",
  hi: "font-[family-name:var(--font-indic)] leading-[1.55]",
  mr: "font-[family-name:var(--font-indic)] leading-[1.55]",
  gu: "font-[family-name:var(--font-gujarati)] leading-[1.55]",
} as const;

function ReviewCard({ review }: { review: (typeof REVIEWS)[number] }) {
  const t = useT();
  const tone = TONE[review.tone];
  const initials = review.name
    .split(" ")
    .map((part) => part[0])
    .join("");
  const quote = review.lang === "en" ? t(review.quote) : review.quote;

  return (
    <figure
      className={`flex w-[min(312px,calc(100vw-48px))] shrink-0 flex-col rounded-[28px] border p-5 shadow-[0_18px_40px_-28px_rgba(16,32,22,0.45)] transition-transform duration-300 hover:-translate-y-1 md:w-[360px] md:p-6 ${tone.card}`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className={`font-display text-[42px] leading-none ${tone.mark}`} aria-hidden="true">
          “
        </span>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${tone.chip}`}>{t(review.outcome)}</span>
      </div>
      <blockquote lang={review.lang === "en" ? undefined : review.lang} className={`mt-2 text-[16px] leading-relaxed md:text-[17px] ${tone.quote} ${QUOTE_FONT[review.lang]}`}>
        {quote}
      </blockquote>
      <figcaption className="mt-6 flex items-center gap-3">
        <span className={`inline-flex size-11 items-center justify-center rounded-full text-[12px] font-semibold ${tone.avatar}`}>
          {initials}
        </span>
        <span className="min-w-0">
          <span className="block text-[14px] font-medium">{review.name}</span>
          <span className={`block text-[12.5px] ${tone.meta}`}>
            {t(review.role)} · {t(review.place)}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

export function Testimonials() {
  const t = useT();
  const loop = [...REVIEWS, ...REVIEWS];
  const reverse = [...REVIEWS.slice(4), ...REVIEWS.slice(0, 4), ...REVIEWS.slice(4), ...REVIEWS.slice(0, 4)];

  return (
    <section id="voices" className="scroll-mt-20 pt-16 md:pt-24">
      <div className="mx-auto max-w-[1180px] px-4 md:px-8">
        <p className="inline-flex rounded-full bg-[#ecfaf3] px-3 py-1 text-[12px] font-medium text-[#118452]">{t("From the stores")}</p>
        <h2 className="mt-4 max-w-[14ch] text-[32px] leading-[1.08] font-medium tracking-[-0.03em] text-balance md:text-[52px]">
          {t("Hear from the stores.")}
        </h2>
        <p className="mt-4 max-w-[42ch] text-[16px] leading-relaxed text-[#575754] md:text-[18px]">
          {t("Farmers and store teams on onion lots across India.")}
        </p>
      </div>
      <div className="mt-10 space-y-4 overflow-hidden md:mt-12">
        <div className="marquee-track flex w-max gap-4 hover:[animation-play-state:paused]">
          {loop.map((review, index) => (
            <ReviewCard key={`${review.name}-${index}`} review={review} />
          ))}
        </div>
        <div className="marquee-track-reverse flex w-max gap-4 hover:[animation-play-state:paused]">
          {reverse.map((review, index) => (
            <ReviewCard key={`${review.name}-rev-${index}`} review={review} />
          ))}
        </div>
      </div>
    </section>
  );
}

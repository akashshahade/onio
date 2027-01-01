import type { Metadata } from "next";
import Link from "next/link";

import { POSTS, formatPostDate } from "@/content/blog";

export const metadata: Metadata = {
  title: "Blog",
  description: "Practical notes on onion storage, sensors and warehouse monitoring.",
  alternates: { canonical: "/blog" },
};

export default function BlogPage() {
  return (
    <main className="relative overflow-hidden bg-[#f6f6f4] px-4 py-14 md:px-8 md:py-20">
      <div className="pointer-events-none absolute inset-0 bg-landing-grid opacity-60" />
      <div className="relative mx-auto max-w-[1180px]">
        <p className="text-[13px] font-medium tracking-[0.16em] text-primary-strong uppercase">Journal</p>
        <h1 className="mt-4 max-w-[12ch] text-[32px] leading-[1.02] font-semibold tracking-[-0.05em] text-[#141414] md:text-[64px]">Storage notes</h1>
        <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-[#5c5c57]">
          Practical writing on onion storage, sensors and smart monitoring.
        </p>
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {POSTS.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="rounded-[28px] border border-[#e2e2dd] bg-white p-6 transition-colors hover:bg-[#fbfaf7]"
            >
              <p className="text-[12px] text-[#7a7a76]">
                {post.topic} · {post.region}
              </p>
              <h2 className="mt-3 text-[22px] font-semibold tracking-[-0.03em] text-[#141414]">{post.title}</h2>
              <p className="mt-3 text-[14.5px] leading-relaxed text-[#5c5c57]">{post.description}</p>
              <p className="mt-5 text-[12.5px] text-[#7a7a76]">
                {formatPostDate(post.date)} · {post.readMinutes} min read
              </p>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}

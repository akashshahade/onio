import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { POSTS, formatPostDate, getPost } from "@/content/blog";
import { SITE_NAME, siteUrl } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return { title: "Post" };
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { title: post.title, description: post.description, type: "article" },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: { "@type": "Organization", name: SITE_NAME },
    publisher: { "@type": "Organization", name: SITE_NAME, url: siteUrl() },
  };

  return (
    <main className="relative overflow-hidden bg-[#f6f6f4] px-4 py-14 md:px-8 md:py-20">
      <div className="pointer-events-none absolute inset-0 bg-landing-grid opacity-60" />
      <article className="relative mx-auto max-w-[760px]">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <Link href="/blog" className="text-[13px] font-medium text-primary-strong hover:underline">
          Back to journal
        </Link>
        <p className="mt-8 text-[12.5px] text-[#7a7a76]">
          {post.topic} · {post.region}
        </p>
        <h1 className="mt-3 text-[28px] leading-[1.08] font-semibold tracking-[-0.045em] text-[#141414] md:text-[48px]">{post.title}</h1>
        <p className="mt-4 text-[13px] text-[#7a7a76]">
          {formatPostDate(post.date)} · {post.readMinutes} min read
        </p>
        <div className="mt-10 space-y-5 rounded-[28px] border border-[#e2e2dd] bg-white p-6 text-[16px] leading-[1.75] text-[#3f3f3a] md:p-10">
          {post.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </article>
    </main>
  );
}

import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/app", "/warehouse", "/alerts", "/devices", "/automation", "/connectivity", "/settings", "/support", "/onboarding", "/profile", "/reset-password", "/auth/", "/api/"],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}

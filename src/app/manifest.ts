import type { MetadataRoute } from "next";

import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} · ${SITE_TAGLINE}`,
    short_name: SITE_NAME,
    description: "Smart monitoring for onion storage.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f8f6",
    theme_color: "#3ecf8e",
    icons: [
      { src: "/brand/onio-mark.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}

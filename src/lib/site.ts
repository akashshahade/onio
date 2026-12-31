export const SITE_NAME = "Onio";
export const SITE_TAGLINE = "Smarter Crop Care";
export const COPYRIGHT_YEAR = 2027;
export const CONTACT_EMAIL = "help@onio.in";

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function copyrightLine() {
  return `© ${COPYRIGHT_YEAR} ${SITE_NAME}`;
}

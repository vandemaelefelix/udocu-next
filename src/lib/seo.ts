export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.udocu.be";

/** Link preview image for pages that don't have one of their own. */
export const DEFAULT_OG_IMAGE = `${SITE_URL}/videos/hero-poster.webp`;

export function getAlternates(path: string = "") {
  const suffix = path ? `/${path}` : "";
  return {
    canonical: `${SITE_URL}${suffix}`,
  };
}

const SITE_HOSTNAMES = new Set([
  "deepbreathingexercises.com",
  "www.deepbreathingexercises.com",
]);

export const SITE_ORIGIN = "https://deepbreathingexercises.com";
export const EMBED_BRAND_ANCHOR = "Breathing timer by Deep Breathing Exercises";

export type EmbedSnippetFormat = "iframe" | "html_link" | "markdown_link";

export function buildCanonicalPatternUrl(
  slug: string,
  localePrefix = "",
): string {
  const normalizedPrefix = localePrefix
    ? localePrefix.startsWith("/")
      ? localePrefix.replace(/\/+$/, "")
      : `/${localePrefix.replace(/\/+$/, "")}`
    : "";
  return `${SITE_ORIGIN}${normalizedPrefix}/breathe/${slug}`;
}

export function buildEmbedIframeSnippet({
  embedUrl,
  canonicalUrl,
}: {
  embedUrl: string;
  canonicalUrl: string;
}): string {
  return [
    `<iframe src="${embedUrl}" width="100%" height="500" frameborder="0" allow="autoplay" style="border-radius:16px;"></iframe>`,
    `<p style="font-size:12px;margin-top:8px;"><a href="${canonicalUrl}" target="_blank" rel="noopener">${EMBED_BRAND_ANCHOR}</a></p>`,
  ].join("\n");
}

export function buildEmbedHtmlLinkSnippet(canonicalUrl: string): string {
  return `<a href="${canonicalUrl}">${EMBED_BRAND_ANCHOR}</a>`;
}

export function buildEmbedMarkdownLinkSnippet(canonicalUrl: string): string {
  return `[${EMBED_BRAND_ANCHOR}](${canonicalUrl})`;
}

export function buildEmbedSnippet({
  format,
  embedUrl,
  canonicalUrl,
}: {
  format: EmbedSnippetFormat;
  embedUrl: string;
  canonicalUrl: string;
}): string {
  if (format === "html_link") return buildEmbedHtmlLinkSnippet(canonicalUrl);
  if (format === "markdown_link") {
    return buildEmbedMarkdownLinkSnippet(canonicalUrl);
  }
  return buildEmbedIframeSnippet({ embedUrl, canonicalUrl });
}

export function extractExternalEmbedHost(
  referrer: string,
  currentOrigin: string,
): string | null {
  if (!referrer || typeof referrer !== "string") return null;

  let refUrl: URL;
  try {
    refUrl = new URL(referrer);
  } catch {
    return null;
  }

  if (refUrl.protocol !== "http:" && refUrl.protocol !== "https:") {
    return null;
  }

  const refHost = refUrl.hostname.toLowerCase();
  if (!refHost) return null;

  try {
    const curUrl = new URL(currentOrigin);
    if (refUrl.origin === curUrl.origin) return null;
    if (refHost === curUrl.hostname.toLowerCase()) return null;
    if (
      SITE_HOSTNAMES.has(refHost) &&
      SITE_HOSTNAMES.has(curUrl.hostname.toLowerCase())
    ) {
      return null;
    }
  } catch {
    // Ignore malformed currentOrigin; still avoid reporting own production hosts.
    if (SITE_HOSTNAMES.has(refHost)) return null;
  }

  return refHost;
}

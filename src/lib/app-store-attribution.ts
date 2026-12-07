import type { LocaleCode } from "../i18n";

export const APPLE_APP_ID = "6786431781";
export const APP_STORE_URL = `https://apps.apple.com/app/id${APPLE_APP_ID}`;
export const SESSION_END_CAMPAIGN_TOKEN = "dbe_session_end";

export const LIVE_LOCALIZED_APP_STORE_LOCALES: ReadonlySet<LocaleCode> =
  new Set([
    "en-US",
    "de-DE",
    "es-ES",
    "fr-FR",
    "it-IT",
    "ja-JP",
    "nl-NL",
    "pl-PL",
    "pt-BR",
    "sv-SE",
  ]);

export function isAppStorePromotionEnabledForLocale(
  locale: LocaleCode,
): boolean {
  return LIVE_LOCALIZED_APP_STORE_LOCALES.has(locale);
}

export function getAppStoreBadgeUrl(locale: LocaleCode): string {
  const badgeLocale = locale.toLowerCase() as Lowercase<LocaleCode>;
  return `https://toolbox.marketingtools.apple.com/api/badges/download-on-the-app-store/black/${badgeLocale}?size=250x83`;
}

export type AppStorePromotionVariant = "landing" | "strip" | "session_end";

const CAMPAIGN_PARAMETER_NAMES = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;

const AD_CLICK_ID_NAMES = ["gclid", "dclid", "gbraid", "wbraid"] as const;
const APPLE_CAMPAIGN_TOKEN = "dbe_website";

export interface IosWebVisitorContext {
  userAgent: string;
  maxTouchPoints?: number;
  isStandalone?: boolean;
  isNativeWrapper?: boolean;
}

export function isIosSafariWebVisitor({
  userAgent,
  maxTouchPoints = 0,
  isStandalone = false,
  isNativeWrapper = false,
}: IosWebVisitorContext): boolean {
  if (isStandalone || isNativeWrapper || !userAgent) return false;
  if (/Android/i.test(userAgent)) return false;

  const isIosDevice =
    /iPhone|iPad|iPod/i.test(userAgent) ||
    (/Macintosh/i.test(userAgent) && maxTouchPoints > 1);
  if (!isIosDevice) return false;

  const isMobileBrowser =
    /AppleWebKit/i.test(userAgent) &&
    /Safari\/|CriOS\/|FxiOS\/|EdgiOS\//i.test(userAgent);
  return isMobileBrowser;
}

export function shouldShowIosSessionHandoff(
  context: IosWebVisitorContext & { isAuthenticated?: boolean },
): boolean {
  if (context.isAuthenticated) return false;
  return isIosSafariWebVisitor(context);
}

function shortHash(value: string) {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return (hash >>> 0).toString(36);
}

export function createAppleCampaignToken(pathname: string) {
  const readablePath =
    pathname === "/"
      ? "home"
      : pathname
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_")
          .replace(/^_+|_+$/g, "");
  const readablePrefix = readablePath.slice(0, 18) || "page";

  return `web_${readablePrefix}_${shortHash(pathname)}`.slice(0, 30);
}

export function createAppStoreDestination({
  currentUrl,
  providerToken = "129077591",
  campaignToken = APPLE_CAMPAIGN_TOKEN,
}: {
  currentUrl: URL;
  providerToken?: string;
  campaignToken?: string;
}) {
  const destination = new URL(APP_STORE_URL);
  const effectiveProviderToken = providerToken.trim() || "129077591";
  if (!/^\d+$/.test(effectiveProviderToken)) {
    return destination.toString();
  }

  const effectiveCampaignToken = campaignToken.trim() || APPLE_CAMPAIGN_TOKEN;
  destination.searchParams.set("pt", effectiveProviderToken);
  destination.searchParams.set("ct", effectiveCampaignToken);
  destination.searchParams.set("mt", "8");
  return destination.toString();
}

export function createAppStoreAnalyticsParams({
  currentUrl,
  destination,
  variant,
}: {
  currentUrl: URL;
  destination: string;
  variant: AppStorePromotionVariant;
}) {
  const params: Record<string, string | boolean> = {
    app_store_placement: variant,
    placement: variant,
    origin_path: currentUrl.pathname,
    link_domain: "apps.apple.com",
    link_url: destination,
    outbound: true,
  };

  for (const name of CAMPAIGN_PARAMETER_NAMES) {
    const value = currentUrl.searchParams.get(name);
    if (value) params[name] = value.slice(0, 100);
  }

  for (const name of AD_CLICK_ID_NAMES) {
    if (currentUrl.searchParams.has(name)) params[`has_${name}`] = true;
  }

  try {
    const appleCampaign = new URL(destination).searchParams.get("ct");
    if (appleCampaign) params.apple_campaign = appleCampaign;
  } catch {
  }

  return params;
}

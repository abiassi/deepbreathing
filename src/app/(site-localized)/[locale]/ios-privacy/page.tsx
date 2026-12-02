import { notFound } from "next/navigation";

import { getLocaleByPrefix, TRANSLATED_LOCALES } from "@/i18n";
import { getIosPrivacyMetadata, IosPrivacyPolicy } from "@/i18n/ios-privacy";

type PageProps = { params: Promise<{ locale: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return TRANSLATED_LOCALES.map(({ routePrefix }) => ({ locale: routePrefix }));
}

async function getLocaleCode(params: PageProps["params"]) {
  const { locale: prefix } = await params;
  const locale = getLocaleByPrefix(prefix);
  if (!locale || locale.routePrefix !== prefix) notFound();
  return locale.code;
}

export async function generateMetadata({ params }: PageProps) {
  return getIosPrivacyMetadata(await getLocaleCode(params));
}

export default async function Page({ params }: PageProps) {
  return <IosPrivacyPolicy locale={await getLocaleCode(params)} />;
}

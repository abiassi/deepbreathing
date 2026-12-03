import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import type { Metadata } from "next";

import {
  AppStorePreviewClient,
  type AppStoreShotRenderData,
} from "./appstore-preview-client";
import { APPSTORE_SHOTS, type AppStoreShotSpec, getShotSpec } from "./shots";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "App Store Screenshot Studio",
  description: "Internal preview and capture route for localized App Store screenshots.",
  robots: { index: false, follow: false },
};

const ROOT = process.cwd();
const LOCALIZATIONS_DIR = path.join(ROOT, "docs", "appstore", "localizations");
const RAW_DIR = path.join(ROOT, "docs", "appstore", "screenshots", "raw");

interface LocalizationCaption {
  title: string;
  accent: string;
  subtitle: string;
}

interface StorefrontLocalizationFile {
  screenshots: Record<string, LocalizationCaption>;
}

async function listAvailableLocales(): Promise<string[]> {
  const entries = await readdir(LOCALIZATIONS_DIR);
  return entries
    .filter((name) => name.endsWith(".json") && name !== "listings.json")
    .map((name) => name.replace(/\.json$/, ""))
    .sort();
}

async function readRawCapture(
  locale: string,
  shotId: string,
  strictRaw: boolean,
): Promise<Buffer> {
  const localizedPath = path.join(RAW_DIR, locale, `${shotId}.png`);
  try {
    return await readFile(localizedPath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    if (strictRaw) {
      throw new Error(`Missing localized raw capture: docs/appstore/screenshots/raw/${locale}/${shotId}.png`);
    }
    return readFile(path.join(RAW_DIR, `${shotId}.png`));
  }
}

async function buildRenderData(
  locale: string,
  shot: AppStoreShotSpec,
  captions: Record<string, LocalizationCaption>,
  strictRaw: boolean,
): Promise<AppStoreShotRenderData> {
  const caption = captions[shot.id];
  if (!caption) {
    throw new Error(`Missing screenshot caption for ${locale}/${shot.id}`);
  }
  const bytes = await readRawCapture(locale, shot.id, strictRaw);
  return {
    shot,
    title: caption.title,
    accent: caption.accent,
    subtitle: caption.subtitle,
    imageDataUri: `data:image/png;base64,${bytes.toString("base64")}`,
    sourceWidth: bytes.readUInt32BE(16),
    sourceHeight: bytes.readUInt32BE(20),
  };
}

interface PageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AppStorePreviewPage({ searchParams }: PageProps) {
  const resolved = (await searchParams) ?? {};
  const availableLocales = await listAvailableLocales();
  const requestedLocale = firstParam(resolved.locale) ?? "en-US";
  const locale = availableLocales.includes(requestedLocale) ? requestedLocale : "en-US";
  const capture = firstParam(resolved.capture) === "1";
  const strictRaw = firstParam(resolved.strictRaw) === "1";
  const requestedShot = firstParam(resolved.shot);

  const localization = JSON.parse(
    await readFile(path.join(LOCALIZATIONS_DIR, `${locale}.json`), "utf8"),
  ) as StorefrontLocalizationFile;

  const targetShots = capture ? [getShotSpec(requestedShot)] : APPSTORE_SHOTS;
  const items = await Promise.all(
    targetShots.map((shot) =>
      buildRenderData(locale, shot, localization.screenshots, strictRaw),
    ),
  );

  return (
    <AppStorePreviewClient
      locale={locale}
      availableLocales={availableLocales}
      capture={capture}
      items={items}
    />
  );
}

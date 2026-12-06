#!/usr/bin/env node

/**
 * Rebuild six provisional marketing compositions per selected storefront by capturing
 * the live web app's /appstore-preview route (real globals.css immersive background +
 * ParticleBackground canvas). Follow ../submission-checklist.md before using these
 * previews in App Store Connect.
 *
 * Usage:
 *   node docs/appstore/screenshots/generate-current-marketing.mjs [--locale en-US | --all-locales] [--base-url http://127.0.0.1:3000]
 * Output: marketing/asc-upload/<ascLocale>/. This does not generate the final Build 18 screenshot set.
 */

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { metadataDirectory, selectLocales } from "../../../scripts/appstore/asc-client.mjs";
import { inspectScreenshot } from "../../../scripts/appstore/sync-asc-screenshots.mjs";

const { chromium } = createRequire(new URL("../../../apps/mobile/package.json", import.meta.url))("playwright");
const root = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(root, "../../..");
const uploadRoot = path.join(root, "marketing", "asc-upload");
const fontRoot = new URL("../../../assets/og-fonts/", import.meta.url);

// 428 × 926 CSS px at 3x DPR = exact 1284 × 2778 App Store 6.5" PNG resolution.
const LOGICAL_WIDTH = 428;
const LOGICAL_HEIGHT = 926;
const SCALE_FACTOR = 3;

const shots = [
  { id: "01-active-box-session", theme: "light", seed: 101 },
  { id: "02-mode-library-sheet", theme: "light", seed: 202 },
  { id: "03-duration-selector", theme: "light", seed: 303 },
  { id: "04-speed-settings", theme: "light", seed: 404 },
  { id: "05-completion-summary", theme: "light", seed: 505 },
  { id: "06-dark-mode-session", theme: "dark", seed: 606 },
];

async function fontFace(family, file, weight) {
  const bytes = await readFile(new URL(file, fontRoot));
  return `@font-face { font-family: "${family}"; src: url(data:font/ttf;base64,${bytes.toString("base64")}) format("truetype"); font-weight: ${weight}; font-display: block; }`;
}

function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitForServer(url, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Server still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Timed out waiting for Next.js server at ${url}`);
}

async function ensureWebServer(requestedBaseUrl) {
  if (requestedBaseUrl) {
    const normalized = requestedBaseUrl.replace(/\/+$/, "");
    await waitForServer(`${normalized}/appstore-preview?capture=1&locale=en-US&shot=01-active-box-session`);
    return { baseUrl: normalized, stop: async () => {} };
  }

  const nextDir = path.join(repoRoot, ".next");
  if (!existsSync(path.join(nextDir, "BUILD_ID"))) {
    throw new Error("No production Next.js build found in .next. Run `pnpm exec next build` or pass --base-url http://127.0.0.1:3000.");
  }

  const port = await findFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const child = spawn("pnpm", ["exec", "next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: repoRoot,
    stdio: "ignore",
  });

  const stop = async () => {
    if (child.killed || child.exitCode !== null) return;
    child.kill("SIGTERM");
    await new Promise((resolve) => {
      const timer = setTimeout(() => {
        if (child.exitCode === null) child.kill("SIGKILL");
        resolve();
      }, 3000);
      child.once("exit", () => {
        clearTimeout(timer);
        resolve();
      });
    });
  };

  try {
    await waitForServer(`${baseUrl}/appstore-preview?capture=1&locale=en-US&shot=01-active-box-session`);
    return { baseUrl, stop };
  } catch (error) {
    await stop();
    throw error;
  }
}

async function captureShot(browser, { baseUrl, locale, shot, fontCss, outputPath, label, strictRaw }) {
  const context = await browser.newContext({
    viewport: { width: LOGICAL_WIDTH, height: LOGICAL_HEIGHT },
    deviceScaleFactor: SCALE_FACTOR,
    colorScheme: shot.theme,
  });

  try {
    await context.addInitScript((seed) => {
      let state = seed >>> 0;
      Math.random = () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }, shot.seed);

    const page = await context.newPage();
    // Block third-party analytics scripts during capture so renders never stall offline.
    await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => route.abort());

    const strictParam = strictRaw ? "&strictRaw=1" : "";
    const url = `${baseUrl}/appstore-preview?capture=1${strictParam}&locale=${encodeURIComponent(locale)}&shot=${encodeURIComponent(shot.id)}`;
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.addStyleTag({ content: fontCss });
    await page.waitForSelector('main[data-capture-ready="true"]', { timeout: 15_000 });

    await page.evaluate(async () => {
      await document.fonts.ready;
      window.dispatchEvent(new Event("appstore-preview:refit"));
      await new Promise((resolve) => requestAnimationFrame(resolve));

      const header = document.querySelector("[data-appstore-header]");
      const title = document.querySelector("[data-appstore-title]");
      const device = document.querySelector("[data-appstore-device]");
      if (!header || !title || !device) {
        throw new Error("Missing App Store capture stage elements.");
      }

      const range = document.createRange();
      range.selectNodeContents(title);
      const area = header.getBoundingClientRect();
      const deviceRect = device.getBoundingClientRect();
      const lineTops = [];
      for (const rect of range.getClientRects()) {
        if (rect.width < 0.5 || rect.height < 0.5) continue;
        if (rect.left < area.left - 1 || rect.right > area.right + 1) {
          throw new Error("Headline overflows horizontal safe margins.");
        }
        if (!lineTops.some((top) => Math.abs(top - rect.top) < 4)) {
          lineTops.push(rect.top);
        }
      }
      if (lineTops.length > 2) {
        throw new Error(`Headline wrapped to ${lineTops.length} lines (max 2).`);
      }
      if (area.top < 28) {
        throw new Error("Caption violates top safe margin.");
      }
      if (area.bottom + 14 > deviceRect.top) {
        throw new Error("Caption does not fit above the phone bezel.");
      }

      // Let ParticleBackground draw several frames so initial opacity ramps cleanly.
      for (let frame = 0; frame < 10; frame += 1) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    });

    const image = await page.screenshot({ type: "png", animations: "disabled", omitBackground: false });
    inspectScreenshot(image, label);
    await writeFile(outputPath, image);
  } finally {
    await context.close();
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      locale: { type: "string" },
      locales: { type: "string" },
      "all-locales": { type: "boolean" },
      "base-url": { type: "string" },
      "strict-raw": { type: "boolean" },
      "legacy-flat": { type: "boolean" },
    },
  });
  const modeCount = [values.locale, values.locales, values["all-locales"]].filter(Boolean).length;
  if (modeCount > 1) {
    throw new Error("Choose only one of --locale, --locales, or --all-locales.");
  }
  const strictRaw = Boolean(values["strict-raw"]);
  const requested = values["all-locales"]
    ? undefined
    : values.locales
      ? values.locales.split(",")
      : [values.locale ?? "en-US"];
  const locales = selectLocales(metadataDirectory, requested);
  if (strictRaw) {
    const rawRoot = path.join(root, "raw");
    const missing = [];
    for (const locale of locales) {
      for (const shot of shots) {
        const candidate = path.join(rawRoot, locale, `${shot.id}.png`);
        if (!existsSync(candidate)) missing.push(`${locale}/${shot.id}.png`);
      }
    }
    if (missing.length) {
      throw new Error(`Missing localized raw simulator screenshots under docs/appstore/screenshots/raw/:\n- ${missing.join("\n- ")}`);
    }
  }
  if (values["legacy-flat"]) {
    console.log("Legacy flat files are preserved. Writing locale folders only.");
  }

  const inter = (
    await Promise.all([
      fontFace("Capture Inter", "Inter-Bold.ttf", 700),
      fontFace("Capture Inter", "Inter-Regular.ttf", 400),
    ])
  ).join("\n");
  const japanese = locales.includes("ja")
    ? await fontFace("Capture Japanese", "NotoSansJP-Regular-NoInter.ttf", 400)
    : "";

  const server = await ensureWebServer(values["base-url"]);
  const browser = await chromium.launch({ headless: true });
  try {
    for (const locale of locales) {
      const output = path.join(uploadRoot, locale);
      await mkdir(output, { recursive: true });
      const fontCss = locale === "ja" ? `${inter}\n${japanese}` : inter;
      for (const shot of shots) {
        const label = `${locale}/${shot.id}.png`;
        try {
          await captureShot(browser, {
            baseUrl: server.baseUrl,
            locale,
            shot,
            fontCss,
            outputPath: path.join(output, `${shot.id}.png`),
            label,
            strictRaw,
          });
        } catch (error) {
          throw new Error(`${label}: ${error.message}`, { cause: error });
        }
        console.log(`[wrote] ${label}`);
      }
    }
  } finally {
    await browser.close();
    await server.stop();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

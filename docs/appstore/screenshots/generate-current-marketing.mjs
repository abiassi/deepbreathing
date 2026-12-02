#!/usr/bin/env node

/**
 * Rebuild six provisional marketing compositions per selected storefront.
 * The raw simulator captures are scaled and framed with localized captions.
 * Follow ../submission-checklist.md before using these previews in App Store Connect.
 *
 * Usage: node docs/appstore/screenshots/generate-current-marketing.mjs [--locale en-US | --all-locales]
 * Output: marketing/asc-upload/<ascLocale>/. This does not generate the final Build 18 screenshot set.
 */

import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { metadataDirectory, selectLocales } from "../../../scripts/appstore/asc-client.mjs";
import { inspectScreenshot, SCREENSHOT_WIDTH as WIDTH, SCREENSHOT_HEIGHT as HEIGHT } from "../../../scripts/appstore/sync-asc-screenshots.mjs";

const { chromium } = createRequire(new URL("../../../apps/mobile/package.json", import.meta.url))("playwright");
const root = path.dirname(fileURLToPath(import.meta.url));
const rawRoot = path.join(root, "raw");
const uploadRoot = path.join(root, "marketing", "asc-upload");
const fontRoot = new URL("../../../assets/og-fonts/", import.meta.url);

const CREAM = "#fdf8f2";
const INK = "#26150f";
const MUTED = "#77655d";
const RED = "#ed1d49";

const shots = [
  { id: "01-active-box-session", tilt: 0.8, screenTop: 515, screenWidth: 1000 },
  { id: "02-mode-library-sheet", tilt: -1.4, screenTop: 535, screenWidth: 1040 },
  { id: "03-duration-selector", tilt: -0.8, screenTop: 530, screenWidth: 1000 },
  { id: "04-speed-settings", tilt: 1.2, screenTop: 545, screenWidth: 1020 },
  { id: "05-completion-summary", tilt: -0.8, screenTop: 555, screenWidth: 1020 },
  { id: "06-dark-mode-session", tilt: 0.8, screenTop: 515, screenWidth: 1000 },
];

function escapeHtml(text) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return text.replace(/[&<>"']/g, (character) => entities[character]);
}

function headline({ title, accent }, shotId) {
  if (typeof title !== "string" || typeof accent !== "string" || !accent || !title.includes(accent)) {
    throw new Error(`${shotId} must have a title containing its accent text.`);
  }
  const start = title.indexOf(accent);
  return `${escapeHtml(title.slice(0, start))}<span class="accent">${escapeHtml(accent)}</span>${escapeHtml(title.slice(start + accent.length))}`;
}

async function fontFace(family, file, weight) {
  const bytes = await readFile(new URL(file, fontRoot));
  return `@font-face { font-family: "${family}"; src: url(data:font/ttf;base64,${bytes.toString("base64")}) format("truetype"); font-weight: ${weight}; font-display: block; }`;
}

function marketingMarkup(shot, caption, locale, fontCss, source) {
  const sourceWidth = source.readUInt32BE(16);
  const sourceHeight = source.readUInt32BE(20);
  const screenHeight = Math.round(shot.screenWidth * sourceHeight / sourceWidth);
  const title = headline(caption, shot.id);
  const subtitle = escapeHtml(caption.subtitle);
  const dataUri = `data:image/png;base64,${source.toString("base64")}`;
  return `<!doctype html>
<html lang="${escapeHtml(locale)}"><head><meta charset="utf-8"><style>
  ${fontCss}
  * { box-sizing: border-box; }
  html, body { width: ${WIDTH}px; height: ${HEIGHT}px; margin: 0; overflow: hidden; background: ${CREAM}; }
  body {
    color: ${INK};
    font-family: "Capture Inter", "Capture Japanese", sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .art {
    position: relative;
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    overflow: hidden;
    background:
      radial-gradient(ellipse 820px 1050px at 50% 60%, rgba(239, 29, 73, .15) 0%, rgba(239, 29, 73, .075) 30%, rgba(253, 248, 242, 0) 74%),
      ${CREAM};
  }
  .art::before {
    content: "";
    position: absolute;
    width: 940px;
    height: 540px;
    left: 172px;
    top: 1635px;
    border-radius: 50%;
    background: rgba(237, 29, 73, .09);
    filter: blur(95px);
    pointer-events: none;
  }
  header {
    position: absolute;
    z-index: 2;
    top: 112px;
    left: 64px;
    right: 64px;
    text-align: center;
  }
  h1 {
    margin: 0;
    color: ${INK};
    font-size: 86px;
    font-weight: 700;
    letter-spacing: -3.7px;
    line-height: 1.06;
    text-wrap: balance;
  }
  :lang(ja) h1 {
    font-size: 76px;
    letter-spacing: -0.5px;
    line-height: 1.15;
    word-break: keep-all;
  }
  h1 .accent { color: ${RED}; }
  .subtitle {
    margin: 30px auto 0;
    color: ${MUTED};
    font-size: 31px;
    font-weight: 400;
    letter-spacing: -.45px;
    line-height: 1.25;
    text-wrap: balance;
  }
  .device {
    position: absolute;
    z-index: 1;
    top: ${shot.screenTop}px;
    left: 50%;
    width: ${shot.screenWidth + 56}px;
    height: ${screenHeight + 56}px;
    transform: translateX(-50%) rotate(${shot.tilt}deg);
    padding: 28px;
    border-radius: 116px;
    background: linear-gradient(135deg, #090807 0%, #25211e 47%, #080706 100%);
    box-shadow:
      0 40px 65px rgba(57, 31, 22, .20),
      0 18px 25px rgba(57, 31, 22, .15),
      inset 0 0 0 2px rgba(255, 255, 255, .21);
  }
  .device::before {
    content: "";
    position: absolute;
    top: 34px;
    bottom: 34px;
    left: 10px;
    width: 4px;
    border-radius: 4px;
    background: linear-gradient(#75706b, #252321 30%, #75706b 52%, #2b2927 82%, #6e6964);
    opacity: .8;
  }
  .device::after {
    content: "";
    position: absolute;
    top: 34px;
    bottom: 34px;
    right: 10px;
    width: 3px;
    border-radius: 4px;
    background: linear-gradient(#57514e, #171513 46%, #5f5955);
    opacity: .7;
  }
  .screen {
    position: relative;
    width: ${shot.screenWidth}px;
    height: ${screenHeight}px;
    overflow: hidden;
    border-radius: 86px;
    background: ${CREAM};
    box-shadow: inset 0 0 0 2px rgba(0, 0, 0, .68);
  }
  .screen img {
    display: block;
    width: ${shot.screenWidth}px;
    height: ${screenHeight}px;
    object-fit: fill;
  }
  .ground-shadow {
    position: absolute;
    z-index: 0;
    top: 2630px;
    left: 218px;
    width: 850px;
    height: 82px;
    border-radius: 50%;
    background: rgba(61, 39, 30, .25);
    filter: blur(24px);
  }
</style></head><body>
  <main class="art">
    <header><h1>${title}</h1><p class="subtitle">${subtitle}</p></header>
    <div class="ground-shadow"></div>
    <div class="device"><div class="screen"><img src="${dataUri}" alt="Authentic Deep Breathing app capture"></div></div>
  </main>
</body></html>`;
}

async function readCapture(locale, id) {
  try {
    return await readFile(path.join(rawRoot, locale, `${id}.png`));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    console.log(`[fallback raw] ${locale}/${id}.png → raw/${id}.png`);
    return readFile(path.join(rawRoot, `${id}.png`));
  }
}

async function render(page, markup, outputPath, label) {
  await page.setContent(markup, { waitUntil: "load" });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await document.querySelector(".screen img").decode();
    const header = document.querySelector("header");
    const title = header.querySelector("h1");
    const device = document.querySelector(".device");
    const text = document.createRange();
    text.selectNodeContents(title);
    const fits = () => {
      const area = header.getBoundingClientRect();
      return area.bottom + 52 <= device.getBoundingClientRect().top
        && [...text.getClientRects()].every(({ left, right }) => left >= area.left - 1 && right <= area.right + 1);
    };
    for (let size = parseInt(getComputedStyle(title).fontSize, 10); size > 56 && !fits(); size -= 2) {
      title.style.fontSize = `${size - 2}px`;
    }
    if (!fits()) throw new Error("Caption does not fit above the phone bezel.");
  });
  const image = await page.screenshot({ type: "png", animations: "disabled", omitBackground: false });
  inspectScreenshot(image, label);
  await writeFile(outputPath, image);
}

async function main() {
  const { values } = parseArgs({
    options: {
      locale: { type: "string" },
      "all-locales": { type: "boolean" },
      "legacy-flat": { type: "boolean" },
    },
  });
  if (values.locale && values["all-locales"]) throw new Error("Choose either --locale or --all-locales.");
  const locales = selectLocales(metadataDirectory, values["all-locales"] ? undefined : [values.locale ?? "en-US"]);
  if (values["legacy-flat"]) console.log("Legacy flat files are preserved. Writing locale folders only.");

  const inter = (await Promise.all([
    fontFace("Capture Inter", "Inter-Bold.ttf", 700),
    fontFace("Capture Inter", "Inter-Regular.ttf", 400),
  ])).join("\n");
  const japanese = locales.includes("ja") ? await fontFace("Capture Japanese", "NotoSansJP-Regular-NoInter.ttf", 400) : "";

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
    for (const locale of locales) {
      const { screenshots } = JSON.parse(await readFile(new URL(`${locale}.json`, metadataDirectory), "utf8"));
      const output = path.join(uploadRoot, locale);
      await mkdir(output, { recursive: true });
      const fontCss = locale === "ja" ? `${inter}\n${japanese}` : inter;
      for (const shot of shots) {
        const source = await readCapture(locale, shot.id);
        const label = `${locale}/${shot.id}.png`;
        try {
          await render(page, marketingMarkup(shot, screenshots[shot.id], locale, fontCss, source), path.join(output, `${shot.id}.png`), label);
        } catch (error) {
          throw new Error(`${label}: ${error.message}`, { cause: error });
        }
        console.log(`[wrote] ${label}`);
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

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
const MUTED = "#6d5950";
const RED = "#ed1d49";

const shots = [
  {
    id: "01-active-box-session",
    tilt: 1.1,
    screenTop: 555,
    screenWidth: 930,
    theme: "light",
    baseGradient: "linear-gradient(168deg, #fdf6ef 0%, #faeae1 52%, #f4ded5 100%)",
    primaryGlow: "radial-gradient(ellipse 1360px 1680px at 50% 58%, rgba(237, 29, 73, .34) 0%, rgba(244, 114, 140, .18) 38%, rgba(253, 246, 239, 0) 76%)",
    secondaryGlow: "radial-gradient(circle 760px at 84% 24%, rgba(255, 180, 152, .34) 0%, rgba(255, 180, 152, 0) 72%)",
    accentGlow: "radial-gradient(circle 680px at 14% 82%, rgba(237, 29, 73, .22) 0%, rgba(237, 29, 73, 0) 70%)",
    ringStroke: "rgba(237, 29, 73, .13)",
    ringCenterY: 1580,
    shadowRgb: "92, 28, 38",
  },
  {
    id: "02-mode-library-sheet",
    tilt: -1.3,
    screenTop: 555,
    screenWidth: 950,
    theme: "light",
    baseGradient: "linear-gradient(168deg, #f9f6fd 0%, #f0eaf9 52%, #e6def5 100%)",
    primaryGlow: "radial-gradient(ellipse 1380px 1680px at 50% 56%, rgba(79, 70, 229, .28) 0%, rgba(129, 140, 248, .17) 40%, rgba(249, 246, 253, 0) 76%)",
    secondaryGlow: "radial-gradient(circle 720px at 16% 24%, rgba(237, 29, 73, .15) 0%, rgba(237, 29, 73, 0) 70%)",
    accentGlow: "radial-gradient(circle 720px at 88% 82%, rgba(99, 102, 241, .24) 0%, rgba(99, 102, 241, 0) 72%)",
    ringStroke: "rgba(79, 70, 229, .12)",
    ringCenterY: 1460,
    shadowRgb: "45, 36, 98",
  },
  {
    id: "03-duration-selector",
    tilt: -0.9,
    screenTop: 555,
    screenWidth: 930,
    theme: "light",
    baseGradient: "linear-gradient(168deg, #fdf6ee 0%, #f8ebdc 54%, #f1dcc7 100%)",
    primaryGlow: "radial-gradient(ellipse 1360px 1680px at 50% 58%, rgba(227, 108, 76, .30) 0%, rgba(245, 158, 11, .16) 40%, rgba(253, 246, 238, 0) 76%)",
    secondaryGlow: "radial-gradient(circle 740px at 86% 26%, rgba(244, 162, 97, .30) 0%, rgba(244, 162, 97, 0) 72%)",
    accentGlow: "radial-gradient(circle 680px at 14% 80%, rgba(237, 29, 73, .18) 0%, rgba(237, 29, 73, 0) 70%)",
    ringStroke: "rgba(184, 93, 60, .13)",
    ringCenterY: 1620,
    shadowRgb: "94, 48, 30",
  },
  {
    id: "04-speed-settings",
    tilt: 1.2,
    screenTop: 555,
    screenWidth: 950,
    theme: "light",
    baseGradient: "linear-gradient(168deg, #f5faf8 0%, #e9f3f0 52%, #ddebe6 100%)",
    primaryGlow: "radial-gradient(ellipse 1380px 1680px at 50% 56%, rgba(13, 148, 136, .26) 0%, rgba(45, 212, 191, .14) 40%, rgba(245, 250, 248, 0) 76%)",
    secondaryGlow: "radial-gradient(circle 700px at 84% 22%, rgba(237, 29, 73, .15) 0%, rgba(237, 29, 73, 0) 70%)",
    accentGlow: "radial-gradient(circle 720px at 14% 82%, rgba(13, 148, 136, .22) 0%, rgba(13, 148, 136, 0) 72%)",
    ringStroke: "rgba(13, 148, 136, .12)",
    ringCenterY: 1560,
    shadowRgb: "19, 74, 70",
  },
  {
    id: "05-completion-summary",
    tilt: -0.8,
    screenTop: 560,
    screenWidth: 950,
    theme: "light",
    baseGradient: "linear-gradient(168deg, #fdf6ee 0%, #fae8d8 52%, #f4d8c8 100%)",
    primaryGlow: "radial-gradient(ellipse 1380px 1680px at 50% 58%, rgba(237, 29, 73, .28) 0%, rgba(245, 158, 11, .18) 42%, rgba(253, 246, 238, 0) 76%)",
    secondaryGlow: "radial-gradient(circle 760px at 16% 24%, rgba(245, 158, 11, .26) 0%, rgba(245, 158, 11, 0) 72%)",
    accentGlow: "radial-gradient(circle 700px at 86% 80%, rgba(237, 29, 73, .22) 0%, rgba(237, 29, 73, 0) 70%)",
    ringStroke: "rgba(217, 119, 6, .13)",
    ringCenterY: 1520,
    shadowRgb: "98, 42, 34",
  },
  {
    id: "06-dark-mode-session",
    tilt: 1.0,
    screenTop: 555,
    screenWidth: 930,
    theme: "dark",
    baseGradient: "linear-gradient(172deg, #21120e 0%, #170c09 52%, #0e0706 100%)",
    primaryGlow: "radial-gradient(ellipse 1460px 1760px at 50% 58%, rgba(237, 29, 73, .62) 0%, rgba(190, 24, 93, .32) 42%, rgba(23, 12, 9, 0) 78%)",
    secondaryGlow: "radial-gradient(circle 820px at 84% 24%, rgba(227, 108, 76, .24) 0%, rgba(227, 108, 76, 0) 70%)",
    accentGlow: "radial-gradient(circle 780px at 16% 84%, rgba(225, 29, 72, .30) 0%, rgba(225, 29, 72, 0) 72%)",
    ringStroke: "rgba(255, 138, 162, .16)",
    ringCenterY: 1580,
    shadowRgb: "0, 0, 0",
  },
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
  const isDark = shot.theme === "dark";
  const ink = isDark ? "#fdf8f2" : INK;
  const muted = isDark ? "#ceb6a8" : MUTED;
  const accent = isDark ? "#ff426b" : RED;
  const canvasFallback = isDark ? "#150b09" : CREAM;
  const rimHighlight = isDark ? "rgba(255, 232, 222, .30)" : "rgba(255, 255, 255, .24)";
  const deviceShadow = isDark
    ? "0 48px 90px rgba(0, 0, 0, .62), 0 22px 36px rgba(0, 0, 0, .44)"
    : `0 44px 78px rgba(${shot.shadowRgb}, .22), 0 18px 28px rgba(${shot.shadowRgb}, .15)`;
  const groundShadowTop = Math.min(HEIGHT - 96, shot.screenTop + screenHeight + 56 - 18);
  const groundShadowColor = isDark ? "rgba(0, 0, 0, .58)" : `rgba(${shot.shadowRgb}, .24)`;
  const grainSvg = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves="3" stitchTiles="stitch"/></filter><rect width="240" height="240" filter="url(%23n)" opacity="0.5"/></svg>')}`;
  return `<!doctype html>
<html lang="${escapeHtml(locale)}"><head><meta charset="utf-8"><style>
  ${fontCss}
  * { box-sizing: border-box; }
  html, body { width: ${WIDTH}px; height: ${HEIGHT}px; margin: 0; overflow: hidden; background: ${canvasFallback}; }
  body {
    color: ${ink};
    font-family: "Capture Inter", "Capture Japanese", sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .art {
    position: relative;
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    overflow: hidden;
    background:
      ${shot.primaryGlow},
      ${shot.secondaryGlow},
      ${shot.accentGlow},
      ${shot.baseGradient};
  }
  .art::before {
    content: "";
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse 140% 110% at 50% 42%, transparent 52%, ${isDark ? "rgba(6, 2, 2, .48)" : `rgba(${shot.shadowRgb}, .07)`} 100%);
    pointer-events: none;
  }
  .art::after {
    content: "";
    position: absolute;
    inset: 0;
    background-image: url("${grainSvg}");
    background-size: 240px 240px;
    opacity: ${isDark ? ".06" : ".045"};
    mix-blend-mode: soft-light;
    pointer-events: none;
  }
  .rings {
    position: absolute;
    inset: 0;
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    z-index: 0;
    pointer-events: none;
  }
  header {
    position: absolute;
    z-index: 2;
    top: 120px;
    left: 64px;
    right: 64px;
    text-align: center;
  }
  h1 {
    margin: 0;
    color: ${ink};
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
  h1 .accent { color: ${accent}; }
  .subtitle {
    margin: 28px auto 0;
    color: ${muted};
    font-size: 32px;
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
    background: linear-gradient(135deg, #141210 0%, #2a2521 47%, #0d0b0a 100%);
    box-shadow:
      ${deviceShadow},
      inset 0 0 0 2px ${rimHighlight};
  }
  .screen {
    position: relative;
    width: ${shot.screenWidth}px;
    height: ${screenHeight}px;
    overflow: hidden;
    border-radius: 86px;
    background: ${canvasFallback};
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
    top: ${groundShadowTop}px;
    left: 232px;
    width: 820px;
    height: 78px;
    border-radius: 50%;
    background: ${groundShadowColor};
    filter: blur(26px);
  }
</style></head><body>
  <main class="art">
    <svg class="rings" viewBox="0 0 ${WIDTH} ${HEIGHT}" fill="none" aria-hidden="true">
      <circle cx="642" cy="${shot.ringCenterY}" r="560" stroke="${shot.ringStroke}" stroke-width="2.5" />
      <circle cx="642" cy="${shot.ringCenterY}" r="760" stroke="${shot.ringStroke}" stroke-width="2" opacity=".78" />
      <circle cx="642" cy="${shot.ringCenterY}" r="980" stroke="${shot.ringStroke}" stroke-width="1.5" opacity=".52" />
      <circle cx="642" cy="${shot.ringCenterY}" r="1220" stroke="${shot.ringStroke}" stroke-width="1.5" opacity=".30" />
    </svg>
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

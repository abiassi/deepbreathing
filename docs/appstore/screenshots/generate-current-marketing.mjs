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

// Canon theme surfaces and mode palettes from packages/domain/src/{patterns,sensory}.ts
// and apps/mobile/src/components/breathing-web/styles/source.css.
const LIGHT_SURFACE = "#fdf8f2";
const LIGHT_INK = "#291c14";
const LIGHT_MUTED = "#6e5645";
const DARK_SURFACE = "#221711";
const DARK_INK = "#fbf1e7";
const DARK_MUTED = "#d4bca8";

const CANON_MODES = {
  box: {
    color: "#e11d48",
    orbAccent: "#fb7185",
    particle: "#fda4af",
    darkBackground: "#14070b",
    darkAccent: "#3b0b18",
  },
  relax: {
    color: "#4f46e5",
    orbAccent: "#818cf8",
    particle: "#a5b4fc",
    darkBackground: "#070716",
    darkAccent: "#1e1b4b",
  },
  belly: {
    color: "#f59e0b",
    orbAccent: "#fcd34d",
    particle: "#fde68a",
    darkBackground: "#1a0e02",
    darkAccent: "#78350f",
  },
  coherent: {
    color: "#059669",
    orbAccent: "#34d399",
    particle: "#6ee7b7",
    darkBackground: "#031410",
    darkAccent: "#064e3b",
  },
};

const shots = [
  { id: "01-active-box-session", tilt: 1.1, screenTop: 555, screenWidth: 930, theme: "light", mode: "box", ringCenterY: 1580, seed: 101 },
  { id: "02-mode-library-sheet", tilt: -1.3, screenTop: 555, screenWidth: 950, theme: "light", mode: "relax", ringCenterY: 1460, seed: 202 },
  { id: "03-duration-selector", tilt: -0.9, screenTop: 555, screenWidth: 930, theme: "light", mode: "belly", ringCenterY: 1620, seed: 303 },
  { id: "04-speed-settings", tilt: 1.2, screenTop: 555, screenWidth: 950, theme: "light", mode: "coherent", ringCenterY: 1560, seed: 404 },
  { id: "05-completion-summary", tilt: -0.8, screenTop: 560, screenWidth: 950, theme: "light", mode: "box", ringCenterY: 1520, seed: 505 },
  { id: "06-dark-mode-session", tilt: 1.0, screenTop: 555, screenWidth: 930, theme: "dark", mode: "box", ringCenterY: 1580, seed: 606 },
];

function parseHex(hex) {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function blendHex(baseHex, tintHex, ratio) {
  const [br, bg, bb] = parseHex(baseHex);
  const [tr, tg, tb] = parseHex(tintHex);
  const mix = (a, b) => Math.round(a + (b - a) * ratio).toString(16).padStart(2, "0");
  return `#${mix(br, tr)}${mix(bg, tg)}${mix(bb, tb)}`;
}

function hexToRgba(hex, alpha) {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function renderParticlesSvg(shot, mode, isDark) {
  const rand = mulberry32(shot.seed);
  const circles = [];
  const total = 115;
  const cx = WIDTH / 2;
  const cy = shot.ringCenterY;

  for (let i = 0; i < total; i += 1) {
    let x;
    let y;
    // Concentrate roughly half of the field in the visible bands around the phone
    // and top/bottom atmosphere so particles echo ParticleBackground.tsx cleanly.
    const band = rand();
    if (band < 0.32) {
      x = rand() * 235;
      y = 320 + rand() * (HEIGHT - 380);
    } else if (band < 0.64) {
      x = WIDTH - rand() * 235;
      y = 320 + rand() * (HEIGHT - 380);
    } else if (band < 0.84) {
      x = 40 + rand() * (WIDTH - 80);
      y = 48 + rand() * 540;
    } else {
      x = 40 + rand() * (WIDTH - 80);
      y = HEIGHT - 280 + rand() * 250;
    }

    // Keep the headline and subtitle zone uncluttered while letting soft dots frame the edges.
    if (y < 410 && x > 210 && x < WIDTH - 210) {
      continue;
    }

    const dist = Math.hypot(x - cx, y - cy);
    const proximity = Math.max(0, 1 - dist / 1550);
    // Mirrors ParticleBackground.tsx (1..4 CSS px scaled ~3x to 1284px canvas).
    const r = +(2.8 + rand() * 7.4 + proximity * 1.8).toFixed(1);
    const baseAlpha = 0.14 + rand() * 0.42 + proximity * 0.12;
    const headerFade = y < 480 ? 0.58 : 1;
    const alpha = Math.min(isDark ? 0.72 : 0.56, +(baseAlpha * headerFade).toFixed(3));
    const fill = isDark
      ? (rand() < 0.65 ? mode.color : mode.orbAccent)
      : (rand() < 0.78 ? mode.color : mode.orbAccent);
    circles.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}" opacity="${alpha}" />`);
  }

  return circles.join("");
}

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
  const mode = CANON_MODES[shot.mode];
  const baseSurface = isDark ? DARK_SURFACE : LIGHT_SURFACE;
  const ink = isDark ? DARK_INK : LIGHT_INK;
  const muted = isDark ? DARK_MUTED : LIGHT_MUTED;
  // Keep strong WCAG headline contrast using canon Box crimson on light cards and canon Box orbAccent on dark.
  const accent = isDark ? CANON_MODES.box.orbAccent : CANON_MODES.box.color;

  // Derive the canvas wash strictly from canon surfaces + canon mode palette (same blendHex approach as index.tsx).
  const washTop = isDark ? DARK_SURFACE : LIGHT_SURFACE;
  const washMid = isDark ? blendHex(DARK_SURFACE, mode.darkAccent, 0.45) : blendHex(LIGHT_SURFACE, mode.color, 0.08);
  const washBottom = isDark ? mode.darkBackground : blendHex(LIGHT_SURFACE, mode.color, 0.16);
  const baseGradient = `linear-gradient(170deg, ${washTop} 0%, ${washMid} 52%, ${washBottom} 100%)`;

  const primaryGlow = isDark
    ? `radial-gradient(ellipse 1460px 1760px at 50% 58%, ${hexToRgba(mode.color, 0.56)} 0%, ${hexToRgba(mode.darkAccent, 0.45)} 44%, ${hexToRgba(mode.darkBackground, 0)} 78%)`
    : `radial-gradient(ellipse 1380px 1680px at 50% 58%, ${hexToRgba(mode.color, 0.30)} 0%, ${hexToRgba(mode.orbAccent, 0.20)} 42%, ${hexToRgba(LIGHT_SURFACE, 0)} 76%)`;
  const secondaryGlow = isDark
    ? `radial-gradient(circle 800px at 84% 24%, ${hexToRgba(mode.orbAccent, 0.18)} 0%, ${hexToRgba(mode.orbAccent, 0)} 72%)`
    : `radial-gradient(circle 760px at 84% 24%, ${hexToRgba(mode.orbAccent, 0.28)} 0%, ${hexToRgba(mode.orbAccent, 0)} 72%)`;
  const accentGlow = isDark
    ? `radial-gradient(circle 760px at 16% 84%, ${hexToRgba(mode.color, 0.28)} 0%, ${hexToRgba(mode.color, 0)} 72%)`
    : `radial-gradient(circle 720px at 14% 82%, ${hexToRgba(mode.color, 0.20)} 0%, ${hexToRgba(mode.color, 0)} 72%)`;

  const shadowHex = isDark ? mode.darkBackground : blendHex(LIGHT_INK, mode.color, 0.35);
  const ringStroke = hexToRgba(isDark ? mode.particle : mode.color, isDark ? 0.15 : 0.13);
  const rimHighlight = isDark ? hexToRgba(DARK_INK, 0.28) : "rgba(255, 255, 255, .24)";
  const deviceShadow = isDark
    ? "0 48px 90px rgba(0, 0, 0, .62), 0 22px 36px rgba(0, 0, 0, .44)"
    : `0 44px 78px ${hexToRgba(shadowHex, 0.22)}, 0 18px 28px ${hexToRgba(shadowHex, 0.15)}`;
  const groundShadowTop = Math.min(HEIGHT - 96, shot.screenTop + screenHeight + 56 - 18);
  const groundShadowColor = isDark ? "rgba(0, 0, 0, .58)" : hexToRgba(shadowHex, 0.24);
  const particlesSvg = renderParticlesSvg(shot, mode, isDark);
  const grainSvg = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves="3" stitchTiles="stitch"/></filter><rect width="240" height="240" filter="url(%23n)" opacity="0.5"/></svg>')}`;
  return `<!doctype html>
<html lang="${escapeHtml(locale)}"><head><meta charset="utf-8"><style>
  ${fontCss}
  * { box-sizing: border-box; }
  html, body { width: ${WIDTH}px; height: ${HEIGHT}px; margin: 0; overflow: hidden; background: ${baseSurface}; }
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
      ${primaryGlow},
      ${secondaryGlow},
      ${accentGlow},
      ${baseGradient};
  }
  .art::before {
    content: "";
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse 140% 110% at 50% 42%, transparent 52%, ${isDark ? hexToRgba(mode.darkBackground, 0.56) : hexToRgba(shadowHex, 0.08)} 100%);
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
  .atmosphere {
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
    background: ${baseSurface};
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
    <svg class="atmosphere" viewBox="0 0 ${WIDTH} ${HEIGHT}" fill="none" aria-hidden="true">
      <circle cx="642" cy="${shot.ringCenterY}" r="560" stroke="${ringStroke}" stroke-width="2.5" />
      <circle cx="642" cy="${shot.ringCenterY}" r="760" stroke="${ringStroke}" stroke-width="2" opacity=".78" />
      <circle cx="642" cy="${shot.ringCenterY}" r="980" stroke="${ringStroke}" stroke-width="1.5" opacity=".52" />
      <circle cx="642" cy="${shot.ringCenterY}" r="1220" stroke="${ringStroke}" stroke-width="1.5" opacity=".30" />
      ${particlesSvg}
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

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { createElement } from "react";
import { ImageResponse } from "@vercel/og";
import { loadOgFonts } from "../../src/lib/og-fonts.ts";

const ROOT = process.cwd();
const fontImport = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "./og-fonts" && context.parentURL?.endsWith("/og-fonts-static.ts")) {
      return nextResolve("./og-fonts.ts", context);
    }
    return nextResolve(specifier, context);
  },
});
const { loadStaticOgFonts } = await import("../../src/lib/og-fonts-static.ts");
fontImport.deregister();

const ROUTES = [
  "src/app/og/route.tsx",
  "src/app/og/[slug]/route.tsx",
];

const wave2Cases = [
  { text: "박스 호흡", locale: undefined, family: "Noto Sans KR" },
  { text: "箱式呼吸", locale: "zh-TW", family: "Noto Sans TC" },
];

function fontNamesAndWeights(fonts) {
  return fonts.map(({ name, weight }) => [name, weight]);
}

const interFonts = [["Inter", 400], ["Inter", 700]];

function mockGoogleFonts(t) {
  const requests = [];
  t.mock.method(globalThis, "fetch", async (input) => {
    const url = new URL(input);
    if (url.hostname === "fonts.googleapis.com") {
      requests.push(Object.fromEntries(url.searchParams));
      return new Response("src: url(https://fonts.gstatic.com/l/font?kit=example) format('truetype');");
    }
    assert.equal(url.hostname, "fonts.gstatic.com");
    return new Response(Uint8Array.of(1, 2, 3));
  });
  return requests;
}

test("static Latin and Japanese titles use local fonts", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", () => {
    throw new Error("Static Latin and Japanese fonts must be available offline");
  });
  assert.deepEqual(fontNamesAndWeights(await loadStaticOgFonts("Box breathing")), interFonts);
  for (const text of ["ゆっくり呼吸。", "呼吸", "：60秒"]) {
    assert.deepEqual(fontNamesAndWeights(await loadStaticOgFonts(text)), [
      ...interFonts, ["Noto Sans JP", 400],
    ]);
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test("legacy runtime Japanese subset keeps the requested text and weight", async (t) => {
  const requests = mockGoogleFonts(t);
  const jpSubset = "呼吸：60秒";
  assert.deepEqual(fontNamesAndWeights(await loadOgFonts({ jpSubset })), [
    ...interFonts, ["Noto Sans JP", 700],
  ]);
  assert.deepEqual(requests, [
    { family: "Inter:wght@400" },
    { family: "Inter:wght@700" },
    { family: "Noto Sans JP:wght@700", text: jpSubset },
  ]);
});

for (const { text, locale, family } of wave2Cases) {
  test(`runtime requests a bold ${family} subset for ${text}`, async (t) => {
    const requests = mockGoogleFonts(t);
    assert.deepEqual(fontNamesAndWeights(await loadOgFonts({ text, locale })), [
      ...interFonts, [family, 700],
    ]);
    assert.deepEqual(requests.at(-1), { family: `${family}:wght@700`, text });
  });

  test(`static loader supplies regular ${family} for ${text}`, async (t) => {
    const requests = mockGoogleFonts(t);
    assert.deepEqual(fontNamesAndWeights(await loadStaticOgFonts(text, locale)), [
      ...interFonts, [family, 400],
    ]);
    if (requests.length) {
      assert.deepEqual(requests, [{ family: `${family}:wght@400`, text }]);
    }
  });
}

test("Wave 2 text renders with live Google Fonts and no Satori font downloads", {
  skip: process.env.CHECK_OG_FONTS_LIVE !== "1",
}, async (t) => {
  const cases = [];
  for (const { text, locale } of wave2Cases) {
    cases.push({ text, fonts: await loadStaticOgFonts(text, locale) });
    cases.push({ text, fonts: await loadOgFonts({ text, locale }) });
  }
  const fetch = t.mock.method(globalThis, "fetch", () => {
    throw new Error("Satori requested an additional font");
  });
  for (const { text, fonts } of cases) {
    const [{ name, weight, data }] = fonts.slice(-1);
    const title = createElement("div", {
      style: { display: "flex", fontFamily: "Inter", fontSize: 64, fontWeight: 700 },
    }, text);
    const image = new ImageResponse(title, { width: 400, height: 100, fonts });
    const png = Buffer.from(await image.arrayBuffer());
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(fetch.mock.callCount(), 0);
    t.diagnostic(`${text}: ${name} ${weight}, ${data.byteLength} font bytes, ${png.length} PNG bytes`);
  }
});

for (const rel of ROUTES) {
  test(`${rel} passes fonts to ImageResponse so satori has glyphs to render`, () => {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `missing ${rel}`);
    const src = fs.readFileSync(full, "utf8");
    assert.match(src, /loadOgFonts/, `${rel} should import + call loadOgFonts`);
    assert.match(src, /fonts:\s*(\[|await\s+loadOgFonts)/, `${rel} should pass a fonts option to ImageResponse`);
  });
}

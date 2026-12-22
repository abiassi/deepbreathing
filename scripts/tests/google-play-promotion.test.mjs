import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import * as i18n from "../../src/i18n/index.ts";
import * as attribution from "../../src/lib/app-store-attribution.ts";
import * as analytics from "../../src/lib/analytics/google-analytics.ts";
import * as copy from "../../src/components/google-play-copy.ts";

const android =
  "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36";
const iphone =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";
const desktop =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131 Safari/537.36";

const { outputText } = ts.transpileModule(
  readFileSync(
    new URL("../../src/components/app-store-promotion.tsx", import.meta.url),
    "utf8",
  ),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022,
    },
  },
);

function renderPromotion(userAgent, locale = "en-US") {
  const components = {};
  const imports = {
    // Render React's browser snapshot instead of its pre-hydration fallback.
    react: { ...React, useSyncExternalStore: (_, snapshot) => snapshot() },
    "react/jsx-runtime": jsxRuntime,
    "next/navigation": { usePathname: () => "/" },
    "@/i18n": i18n,
    "@/lib/app-store-attribution": attribution,
    "@/lib/analytics/google-analytics": analytics,
    "./google-play-copy": copy,
  };
  vm.runInNewContext(outputText, {
    exports: components,
    require: (id) => imports[id],
    process,
    URL,
    navigator: { userAgent },
  });
  return renderToStaticMarkup(
    React.createElement(components.AppStorePromotion, {
      locale,
      variant: "landing",
    }),
  );
}

test("only literal true enables Play links and the Android handoff", (t) => {
  const previous = process.env.NEXT_PUBLIC_GOOGLE_PLAY_LIVE;
  t.after(() => {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_GOOGLE_PLAY_LIVE;
    else process.env.NEXT_PUBLIC_GOOGLE_PLAY_LIVE = previous;
  });
  delete process.env.NEXT_PUBLIC_GOOGLE_PLAY_LIVE;
  assert.equal(attribution.isGooglePlayLive(), false);
  const original = renderPromotion(iphone);
  assert.match(original, /apps\.apple\.com/);
  assert.match(original, /now on iPhone/);
  assert.doesNotMatch(original, /play\.google\.com|Android/);
  for (const flag of ["false", "TRUE", "1", ""]) {
    process.env.NEXT_PUBLIC_GOOGLE_PLAY_LIVE = flag;
    assert.equal(renderPromotion(android), original);
    assert.equal(renderPromotion(desktop), original);
    assert.equal(
      attribution.shouldShowAndroidSessionHandoff({ userAgent: android }),
      false,
    );
  }

  process.env.NEXT_PUBLIC_GOOGLE_PLAY_LIVE = "true";
  assert.equal(renderPromotion(iphone), original);
  for (const userAgent of [desktop, ""]) {
    const html = renderPromotion(userAgent);
    assert.match(html, /Available on iOS and Android/);
    assert.match(html, /href="https:\/\/apps\.apple\.com/);
    assert.match(html, /href="https:\/\/play\.google\.com/);
  }
  for (const code of i18n.SUPPORTED_LOCALES) {
    const html = renderPromotion(android, code);
    assert.match(html, /href="https:\/\/play\.google\.com/);
    assert.ok(html.includes(attribution.getGooglePlayBadgeUrl(code)));
    assert.ok(html.includes(copy.playCopy[code].badgeAlt));
    assert.doesNotMatch(html, /apps\.apple\.com|iPhone/);
  }
  assert.equal(
    attribution.shouldShowAndroidSessionHandoff({ userAgent: android }),
    true,
  );
  for (const exclusion of [
    { isStandalone: true },
    { isNativeWrapper: true },
    { isAuthenticated: true },
    { userAgent: android.replace("Pixel 9", "Pixel 9; wv") },
    { userAgent: iphone },
    { userAgent: desktop },
    { userAgent: "" },
  ]) {
    assert.equal(
      attribution.shouldShowAndroidSessionHandoff({
        userAgent: android,
        ...exclusion,
      }),
      false,
    );
  }
});

test("Play referrer stays stable and GA4 attributes the actual destination", () => {
  const currentUrl = new URL(
    "https://deepbreathingexercises.com/es/?utm_source=email",
  );
  for (const variant of ["landing", "strip", "session_end"]) {
    const destination = attribution.createGooglePlayDestination(
      variant,
      "es-ES",
    );
    assert.equal(
      destination,
      "https://play.google.com/store/apps/details?id=com.deepbreathing.app&referrer=utm_source%3Ddeepbreathingexercises.com%26utm_medium%3Dweb%26utm_campaign%3Ddbe_website%26utm_content%3D" +
        variant +
        "_es-ES",
    );
    const params = attribution.createAppStoreAnalyticsParams({
      currentUrl,
      destination,
      variant,
    });
    assert.equal(params.store_platform, "android");
    assert.equal(params.link_domain, "play.google.com");
    assert.equal(params.placement, variant);
    assert.equal(params.utm_source, "email");
    assert.equal("platform" in params, false);
    assert.equal("apple_campaign" in params, false);
  }
  const apple = attribution.createAppStoreAnalyticsParams({
    currentUrl,
    destination: attribution.createAppStoreDestination({ currentUrl }),
    variant: "landing",
  });
  assert.equal(apple.store_platform, "ios");
  assert.equal(apple.link_domain, "apps.apple.com");
  assert.equal("platform" in apple, false);
});

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import * as jsxRuntime from "react/jsx-runtime";
import * as analytics from "../../src/lib/analytics/google-analytics.ts";

const ROOT = process.cwd();
const GA_SCRIPT_PATH = path.join(ROOT, "src", "components", "analytics", "GoogleAnalyticsScript.tsx");
const SITE_DOCUMENT_PATH = path.join(ROOT, "src", "components", "layout", "site-document.tsx");
const GOOGLE_ANALYTICS_PATH = path.join(ROOT, "src", "lib", "analytics", "google-analytics.ts");

test("GoogleAnalyticsScript component exists and is client-side", () => {
  assert.ok(
    fs.existsSync(GA_SCRIPT_PATH),
    `GoogleAnalyticsScript expected at ${GA_SCRIPT_PATH}`
  );
  const src = fs.readFileSync(GA_SCRIPT_PATH, "utf8");
  assert.match(src, /["']use client["']/, "must be a client component");
  assert.match(src, /export\s+function\s+GoogleAnalyticsScript/, "must export GoogleAnalyticsScript");
});

test("GoogleAnalyticsScript imports production hostname constants", () => {
  const src = fs.readFileSync(GA_SCRIPT_PATH, "utf8");
  assert.match(src, /PRODUCTION_HOSTNAMES/, "must import PRODUCTION_HOSTNAMES");
  assert.match(src, /GOOGLE_ANALYTICS_SCRIPT_SRC/, "must import GA script src");
  assert.ok(!src.includes("GOOGLE_ANALYTICS_INLINE_INIT_SCRIPT"), "queue bootstrap must not wait for this client component");
});

test("GoogleAnalyticsScript renders only after verifying a production host", () => {
  const { outputText } = ts.transpileModule(fs.readFileSync(GA_SCRIPT_PATH, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  });
  const domain = "deepbreathingexercises.com";
  for (const hostname of ["localhost", `origin.${domain}`, domain, `www.${domain}`]) {
    const components = {};
    let state;
    let onMount;
    const imports = {
      react: {
        useState: (initial) => [state ?? initial, (value) => { state = value; }],
        useEffect: (effect) => { onMount = effect; },
      },
      "react/jsx-runtime": jsxRuntime,
      "next/script": { default: "script" },
      "@/lib/analytics/google-analytics": analytics,
    };
    vm.runInNewContext(outputText, {
      exports: components, require: (id) => imports[id], window: { location: { hostname } },
    });
    assert.equal(components.GoogleAnalyticsScript(), null, "no script before mount");
    onMount();
    const script = components.GoogleAnalyticsScript();
    if (hostname === domain || hostname === `www.${domain}`) {
      assert.equal(script?.props.src, analytics.GOOGLE_ANALYTICS_SCRIPT_SRC, hostname);
    } else {
      assert.equal(script, null, hostname);
    }
  }
});

test("SiteDocument bootstraps the queue before mounting analytics consumers", () => {
  const src = fs.readFileSync(SITE_DOCUMENT_PATH, "utf8");
  assert.match(src, /import\s+{\s*GoogleAnalyticsScript\s*}/, "must import GoogleAnalyticsScript");
  assert.match(src, /GOOGLE_ANALYTICS_INLINE_INIT_SCRIPT/, "must import the queue bootstrap");
  assert.match(src, /id=["']ga4-init["']\s+strategy=["']beforeInteractive["']/, "the queue must exist before React mount effects");
  assert.match(src, /<GoogleAnalyticsScript\s*\/>/, "must render GoogleAnalyticsScript component");
  assert.ok(!src.includes("GOOGLE_ANALYTICS_SCRIPT_SRC"), "must not directly use GOOGLE_ANALYTICS_SCRIPT_SRC");
  assert.ok(src.indexOf('id="ga4-init"') < src.indexOf("<PageViewTracker"), "queue bootstrap must precede mount-time event consumers");
});

test("SiteDocument owns only the queue bootstrap, not the remote script", () => {
  const siteDocSrc = fs.readFileSync(SITE_DOCUMENT_PATH, "utf8");
  const gaAnalyticsSrc = fs.readFileSync(GOOGLE_ANALYTICS_PATH, "utf8");

  assert.ok(!siteDocSrc.includes("GOOGLE_ANALYTICS_SCRIPT_SRC"), "SiteDocument must not import GA script src");
  assert.match(siteDocSrc, /GOOGLE_ANALYTICS_INLINE_INIT_SCRIPT/, "SiteDocument must install the queue before child effects");
  assert.match(gaAnalyticsSrc, /export\s+const\s+GOOGLE_ANALYTICS_SCRIPT_SRC/, "GA script src must be exported");
  assert.match(gaAnalyticsSrc, /export\s+const\s+GOOGLE_ANALYTICS_INLINE_INIT_SCRIPT/, "GA init script must be exported");
});

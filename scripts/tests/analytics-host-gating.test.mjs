import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { PRODUCTION_HOSTNAMES } from "../../src/lib/analytics/google-analytics.ts";

const ROOT = process.cwd();
const PAGE_VIEW_TRACKER_PATH = path.join(ROOT, "src", "components", "analytics", "PageViewTracker.tsx");
const domain = "deepbreathingexercises.com";
const CONVERSION_TRIGGERS_PATH = path.join(ROOT, "src", "lib", "conversion", "use-conversion-triggers.ts");

test("PageViewTracker emits a clean path and the full location only on production hosts", () => {
  const { outputText } = ts.transpileModule(fs.readFileSync(PAGE_VIEW_TRACKER_PATH, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  });
  const components = {};
  const events = [];
  const window = { gtag: (...args) => events.push(args) };
  const imports = {
    react: { useEffect: (effect) => effect() },
    "next/navigation": {
      usePathname: () => window.location.pathname,
      useSearchParams: () => window.location.searchParams,
    },
  };
  vm.runInNewContext(outputText, {
    exports: components, require: (id) => imports[id], window,
    document: { title: "Breathe", addEventListener() {} },
  });

  for (const host of ["localhost", "127.0.0.1", "0.0.0.0", `origin.${domain}`, "preview.example"]) {
    window.location = new URL(`https://${host}/breathe`);
    components.PageViewTracker();
    assert.equal(events.length, 0, host);
  }
  for (const host of [domain, `www.${domain}`]) {
    for (const query of ["?ref=sample", ""]) {
      window.location = new URL(`https://${host}/breathe${query}`);
      components.PageViewTracker();
      assert.equal(events.length, 1, window.location.href);
      const [command, name, params] = events.pop();
      assert.equal(command, "event");
      assert.equal(name, "page_view");
      assert.equal(params.page_path, "/breathe");
      assert.equal(params.page_location, window.location.href);
    }
  }
});

test("Google Analytics allows only the production domain and www", () => {
  assert.deepEqual(PRODUCTION_HOSTNAMES, new Set([domain, `www.${domain}`]));
});

test("Conversion triggers defines local trackEvent that safely fails if gtag unavailable", () => {
  const src = fs.readFileSync(CONVERSION_TRIGGERS_PATH, "utf8");
  assert.match(src, /function\s+trackEvent\s*\(/, "must define local trackEvent function");
  assert.match(src, /typeof\s+window\s*!==\s*["']undefined["']/, "must check if window exists");
  assert.match(src, /typeof\s+\(window\s+as\s+any\)\.gtag\s*===\s*["']function["']/, "must check if gtag function exists");
  assert.match(src, /\(window\s+as\s+any\)\.gtag\s*\(\s*["']event["']/, "must call gtag if available");
});

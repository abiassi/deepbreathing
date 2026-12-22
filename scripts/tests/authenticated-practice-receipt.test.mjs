import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { PRODUCTION_HOSTNAMES } from "../../src/lib/analytics/google-analytics.ts";

const ROOT = process.cwd();
const RECEIPT_PATH = path.join(
  ROOT,
  "src",
  "components",
  "resonance",
  "authenticated-practice-receipt.tsx",
);
const RESONANCE_PATH = path.join(
  ROOT,
  "src",
  "components",
  "resonance",
  "Resonance.tsx",
);
const KEEP_PRACTICE_PATH = path.join(
  ROOT,
  "src",
  "components",
  "auth",
  "keep-practice-sheet.tsx",
);

function readReceipt() {
  assert.ok(fs.existsSync(RECEIPT_PATH), `receipt expected at ${RECEIPT_PATH}`);
  return fs.readFileSync(RECEIPT_PATH, "utf8");
}

test("receipt exposes the localized post-session component contract", () => {
  const source = readReceipt();

  assert.match(source, /["']use client["']/);
  assert.match(source, /export function AuthenticatedPracticeReceipt\s*\(/);
  assert.match(source, /open:\s*boolean/);
  assert.match(source, /labels:\s*AuthenticatedPracticeReceiptLabels/);
  assert.match(source, /summary:\s*string/);
  assert.match(source, /statsHref:\s*string/);
  assert.match(source, /onDismiss:\s*\(\)\s*=>\s*void/);
  assert.match(source, /sessionMode:\s*string/);
  assert.match(source, /sessionSeconds:\s*number/);
  assert.doesNotMatch(source, /\bany\b/, "the component must not use any");
});

test("receipt and account menu events keep UI labels out of GA4 acquisition fields", () => {
  const { outputText } = ts.transpileModule(readReceipt(), {
    fileName: RECEIPT_PATH,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  });
  const events = [];
  const window = { location: new URL("https://deepbreathingexercises.com"), gtag: (...args) => events.push(args) };
  const components = {};
  const imports = {
    react: { useId: () => "receipt", useRef: (current) => ({ current }), useEffect: (effect) => effect() },
    "react/jsx-runtime": { jsx: () => null, jsxs: () => null },
    "lucide-react": {},
    "next/link": {},
    "@/lib/analytics/google-analytics": { PRODUCTION_HOSTNAMES },
  };
  vm.runInNewContext(outputText, { exports: components, require: (id) => imports[id], window });

  const context = { mode: "Box", sessionSeconds: 60.8 };
  components.AuthenticatedPracticeReceipt({
    open: true, sessionMode: context.mode, sessionSeconds: context.sessionSeconds,
    labels: {}, summary: "{duration}", statsHref: "/stats",
  });
  components.trackStatsEntryClick({ ...context, source: "session_receipt" });
  components.trackAccountMenuStatsEntryClick(context);

  const params = { mode: "Box", session_seconds: 60 };
  assert.deepEqual(structuredClone(events), [
    ["event", "stats_entry_shown", { ...params, ui_source: "session_receipt" }],
    ["event", "stats_entry_click", { ...params, ui_source: "session_receipt" }],
    ["event", "stats_entry_click", { ...params, ui_source: "account_menu" }],
  ]);
});

test("receipt gates the validated gtag boundary to production hosts", () => {
  const source = readReceipt();

  assert.match(source, /import\s+\{\s*PRODUCTION_HOSTNAMES\s*\}/);
  assert.match(source, /typeof window === "undefined"/);
  assert.match(source, /PRODUCTION_HOSTNAMES\.has\(window\.location\.hostname\)/);
  assert.match(source, /const candidate = \(window as unknown as \{ gtag\?: unknown \}\)\.gtag/);
  assert.match(source, /function isStatsEntryGtag\(value: unknown\): value is StatsEntryGtag/);
  assert.match(source, /typeof value === "function"/);
  assert.match(source, /return isStatsEntryGtag\(candidate\) \? candidate : undefined/);
});

test("receipt is non-blocking and keyboard/screen-reader accessible", () => {
  const source = readReceipt();
  const renderedCard = source.slice(source.indexOf("return ("));

  assert.match(renderedCard, /<aside/);
  assert.match(renderedCard, /role="status"/);
  assert.match(renderedCard, /aria-live="polite"/);
  assert.match(renderedCard, /aria-labelledby=\{titleId\}/);
  assert.match(renderedCard, /<h2 id=\{titleId\}/);
  assert.match(renderedCard, /labels\.sessionComplete/);
  assert.match(renderedCard, /labels\.yourPractice/);
  assert.match(renderedCard, /statsHref/);
  assert.match(renderedCard, /<button[\s\S]*?type="button"/);
  assert.match(renderedCard, /aria-label=\{labels\.close\}/);
  assert.match(renderedCard, /onClick=\{onDismiss\}/);
  assert.match(renderedCard, /pointer-events-none/);
  assert.match(renderedCard, /pointer-events-auto/);
});

test("shown tracking is one-shot per open cycle and click helpers are typed", () => {
  const source = readReceipt();

  assert.match(source, /const hasReportedOpenRef = useRef\(false\)/);
  assert.match(source, /if \(!open\) \{[\s\S]*?hasReportedOpenRef\.current = false/);
  assert.match(source, /if \(hasReportedOpenRef\.current\) return/);
  assert.match(source, /hasReportedOpenRef\.current = true/);
  assert.match(source, /export function trackStatsEntryClick\(/);
  assert.match(source, /export function trackAccountMenuStatsEntryClick\(/);
  assert.match(source, /source:\s*"account_menu"/);

  const link = source.slice(source.indexOf("<Link"), source.indexOf("</Link>"));
  assert.match(link, /href=\{statsHref\}/);
  assert.match(link, /onClick=\{handleStatsClick\}/);
  assert.match(source, /trackStatsEntryClick\(\{[\s\S]*?source:\s*"session_receipt"/);
  assert.match(source, /if \(!open\) return null/);
});

test("receipt stays authenticated-only, including the local preview", () => {
  const source = fs.readFileSync(RESONANCE_PATH, "utf8");
  const receipt = source.slice(
    source.indexOf("<AuthenticatedPracticeReceipt"),
    source.indexOf("</AuthenticatedPracticeReceipt>"),
  );

  assert.match(
    receipt,
    /open=\{[\s\S]*?isAuthenticated\s*&&[\s\S]*?authenticatedReceipt/,
    "signed-out visitors must never see the authenticated practice receipt",
  );
});

test("the signed-out save-stats prompt keeps Apple and Google signup options", () => {
  const source = fs.readFileSync(KEEP_PRACTICE_PATH, "utf8");

  assert.match(source, /signIn\.social\(\{ provider: "apple"/);
  assert.match(source, /signIn\.social\(\{ provider: "google"/);
  assert.match(source, /t\("auth\.continue_apple"\)/);
  assert.match(source, /t\("auth\.continue_google"\)/);
});

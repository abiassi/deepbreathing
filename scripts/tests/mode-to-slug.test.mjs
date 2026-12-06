import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const ROOT = process.cwd();

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const base = path.join(ROOT, "src", specifier.slice(2));
      for (const candidate of [`${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
        if (fs.existsSync(candidate)) {
          return nextResolve(pathToFileURL(candidate).href, context);
        }
      }
    }

    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      context.parentURL?.startsWith("file://") &&
      !path.extname(specifier)
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const base = path.resolve(parentDir, specifier);
      for (const candidate of [`${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
        if (fs.existsSync(candidate)) {
          return nextResolve(pathToFileURL(candidate).href, context);
        }
      }
    }

    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith("file://") && (url.endsWith(".ts") || url.endsWith(".tsx"))) {
      const source = fs.readFileSync(fileURLToPath(url), "utf8");
      const { outputText } = ts.transpileModule(source, {
        fileName: fileURLToPath(url),
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
        },
      });
      return { format: "module", source: outputText, shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

const { modeToSlug } = await import("../../src/components/resonance/constants.ts");
const { ModeName } = await import("../../src/components/resonance/types.ts");
const { breathingPages, breathingPageMap, modeToBreathingPage } = await import(
  "../../src/data/breathing-pages.ts"
);

const EXPECTED_CANONICAL_SLUGS = {
  [ModeName.Box]: "box",
  [ModeName.Relax]: "4-7-8",
  [ModeName.Coherent]: "coherent",
  [ModeName.Sigh]: "physiological-sigh",
  [ModeName.WimHof]: "wim-hof",
  [ModeName.PursedLip]: "pursed-lip",
  [ModeName.NadiShodhana]: "nadi-shodhana",
  [ModeName.Ujjayi]: "ujjayi",
  [ModeName.Belly]: "belly",
  [ModeName.Buteyko]: "buteyko",
  [ModeName.Tummo]: "tummo",
  [ModeName.BreathOfFire]: "breath-of-fire",
};

test("modeToSlug maps ModeName.WimHof to its canonical wim-hof slug, not a 9D alias route", () => {
  assert.equal(modeToSlug[ModeName.WimHof], "wim-hof");
  assert.notEqual(modeToSlug[ModeName.WimHof], "hope-cartel-9d-breathwork");
  assert.notEqual(modeToSlug[ModeName.WimHof], "9d-breathwork");
});

test("every ModeName maps to a unique canonical route slug and matches modeToBreathingPage", () => {
  const allModes = Object.values(ModeName);
  assert.equal(
    Object.keys(modeToSlug).length,
    allModes.length,
    "modeToSlug must define a canonical slug for every ModeName",
  );

  const seenSlugs = new Set();
  for (const mode of allModes) {
    const slug = modeToSlug[mode];
    assert.equal(
      slug,
      EXPECTED_CANONICAL_SLUGS[mode],
      `Expected modeToSlug[${mode}] to be "${EXPECTED_CANONICAL_SLUGS[mode]}", got "${slug}"`,
    );
    assert.ok(!seenSlugs.has(slug), `Duplicate canonical slug "${slug}" in modeToSlug`);
    seenSlugs.add(slug);

    const page = breathingPageMap[slug];
    assert.ok(page, `Canonical slug "${slug}" for mode "${mode}" must exist in breathingPageMap`);
    assert.equal(
      page.mode,
      mode,
      `Canonical page "${slug}" has mode "${page.mode}", expected "${mode}"`,
    );

    assert.equal(
      modeToBreathingPage[mode]?.slug,
      slug,
      `modeToBreathingPage[${mode}] was overwritten by "${modeToBreathingPage[mode]?.slug}" instead of keeping canonical "${slug}"`,
    );
  }
});

test("alias/proxy pages sharing a ModeName never overwrite the mode's canonical slug", () => {
  const canonicalByMode = new Map();
  for (const page of breathingPages) {
    if (!canonicalByMode.has(page.mode)) {
      canonicalByMode.set(page.mode, page.slug);
    }
  }

  for (const [mode, canonicalSlug] of canonicalByMode.entries()) {
    assert.equal(
      modeToSlug[mode],
      canonicalSlug,
      `modeToSlug[${mode}] should keep first/canonical slug "${canonicalSlug}"`,
    );
    assert.equal(
      modeToBreathingPage[mode]?.slug,
      canonicalSlug,
      `modeToBreathingPage[${mode}] should keep first/canonical slug "${canonicalSlug}"`,
    );
  }
});

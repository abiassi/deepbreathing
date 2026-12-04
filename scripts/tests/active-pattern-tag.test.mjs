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

const {
  formatActivePatternTag,
  getStepperModes,
  resolveModeLabelOverride,
  resolveModeOptionLabel,
} = await import("../../src/components/resonance/active-pattern-tag.ts");
const { ModeName } = await import("../../src/components/resonance/types.ts");
const { breathingPages } = await import("../../src/data/breathing-pages.ts");

const CANONICAL_MODE_SLUG = {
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

test("every proxy pattern page whose slug differs from its canonical mode route defines resolveModeLabelOverride", () => {
  assert.ok(breathingPages.length > 0, "expected breathingPages to be non-empty");
  for (const mode of Object.values(ModeName)) {
    assert.ok(
      CANONICAL_MODE_SLUG[mode],
      `ModeName "${mode}" is missing from CANONICAL_MODE_SLUG in active-pattern-tag.test.mjs.`,
    );
  }
  for (const page of breathingPages) {
    const canonicalSlug = CANONICAL_MODE_SLUG[page.mode];
    assert.ok(
      canonicalSlug,
      `Breathing page "${page.slug}" uses mode "${page.mode}" which has no canonical route slug.`,
    );
    const override = resolveModeLabelOverride(page.slug);
    if (page.slug !== canonicalSlug) {
      assert.ok(
        typeof override === "string" && override.trim().length > 0,
        `Proxy pattern page "${page.slug}" uses analog mode "${page.mode}" (canonical slug "${canonicalSlug}") without an explicit resolveModeLabelOverride("${page.slug}") entry.`,
      );
    } else {
      assert.equal(
        override,
        undefined,
        `Canonical pattern page "${page.slug}" should not define a redundant resolveModeLabelOverride entry.`,
      );
    }
  }
});

test("9D Breathwork explainer routes resolve to the 9D Breathwork mode label override", () => {
  assert.equal(resolveModeLabelOverride("9d-breathwork"), "9D Breathwork");
  assert.equal(resolveModeLabelOverride("hope-cartel-9d-breathwork"), "9D Breathwork");
  assert.equal(resolveModeLabelOverride("wim-hof"), undefined);
  assert.equal(resolveModeLabelOverride("box"), undefined);
});

test("player dock label renders 9D Breathwork on 9D routes across locales and Wim Hof on wim-hof", () => {
  const ninthDimensionOverride = resolveModeLabelOverride("9d-breathwork");
  const hopeCartelOverride = resolveModeLabelOverride("hope-cartel-9d-breathwork");
  const wimHofOverride = resolveModeLabelOverride("wim-hof");

  for (const locale of ["en", "es", "fr", "de", "pt-br"]) {
    assert.equal(
      formatActivePatternTag({
        mode: ModeName.WimHof,
        locale,
        modeLabelOverride: ninthDimensionOverride,
      }),
      "9D Breathwork",
    );
    assert.equal(
      formatActivePatternTag({
        mode: ModeName.WimHof,
        locale,
        modeLabelOverride: hopeCartelOverride,
      }),
      "9D Breathwork",
    );
  }

  assert.equal(
    formatActivePatternTag({
      mode: ModeName.WimHof,
      locale: "en",
      modeLabelOverride: wimHofOverride,
    }),
    "Wim Hof",
  );
});

test("stepping off the initial 9D mode clears the override and shows the target technique label", () => {
  const stepperModes = getStepperModes(ModeName.WimHof, ModeName.WimHof);
  assert.equal(stepperModes[0], ModeName.WimHof);
  assert.equal(stepperModes[1], ModeName.Box);

  assert.equal(
    formatActivePatternTag({
      mode: ModeName.Box,
      locale: "en",
      modeLabelOverride: undefined,
    }),
    "Box Breathing",
  );
});

test("settings mode labels use 9D Breathwork only for the overridden default mode", () => {
  const override = resolveModeLabelOverride("9d-breathwork");

  assert.equal(
    resolveModeOptionLabel({
      mode: ModeName.WimHof,
      defaultMode: ModeName.WimHof,
      locale: "en",
      modeLabelOverride: override,
    }),
    "9D Breathwork",
  );

  assert.equal(
    resolveModeOptionLabel({
      mode: ModeName.Box,
      defaultMode: ModeName.WimHof,
      locale: "en",
      modeLabelOverride: override,
    }),
    "Box",
  );

  assert.equal(
    resolveModeOptionLabel({
      mode: ModeName.WimHof,
      defaultMode: ModeName.WimHof,
      locale: "en",
      modeLabelOverride: undefined,
    }),
    "Wim Hof",
  );
});

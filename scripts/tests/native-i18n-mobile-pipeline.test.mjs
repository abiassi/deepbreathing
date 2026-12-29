import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { compileLocale } from "../i18n/pipeline/compile-locales.mjs";
import { englishPath, readJson, readLocales, root } from "../i18n/pipeline/model.mjs";

const generatedPath = join(root, "apps/mobile/src/i18n/generated-translations.ts");
const generatedCode = ts.transpileModule(await readFile(generatedPath, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const generated = {};
runInNewContext(generatedCode, { exports: generated });

const {
  MOBILE_LOCALES, MOBILE_TRANSLATIONS, SUPPORTED_MOBILE_LOCALE_IDS,
  resolveMobileLocale, formatMobilePlural,
} = generated;

const expectedIds = ["en-us", "es-es", "pt-br", "fr-fr", "de-de", "ja-jp", "it-it", "nl-nl", "pl-pl", "sv-se"];

test("mobile locale selection walks device preferences and respects a supported override", () => {
  for (const [preferences, override, expected] of [
    [["ca-ES", "es-ES", "en-US"], undefined, "es-es"],
    [["es-MX"], undefined, "es-es"],
    [["pt-PT"], undefined, "pt-br"],
    [["FR-CA"], undefined, "fr-fr"],
    [["zh-Hans"], undefined, "en-us"],
    [["ja"], undefined, "ja-jp"],
    [["sv-SE-u-nu-latn"], undefined, "sv-se"],
    [["es-MX", "nl-NL"], undefined, "es-es"],
    [["es-MX"], "pl-PL", "pl-pl"],
    [["es-MX"], "pt-PT", "pt-br"],
    [["es-MX"], "zh-Hans", "es-es"],
    [[], null, "en-us"],
  ]) {
    assert.equal(resolveMobileLocale(preferences, override), expected, JSON.stringify({ preferences, override }));
  }
});

test("every locale has safe mode names, native shell copy, and the same runtime keys", () => {
  assert.deepEqual(Array.from(SUPPORTED_MOBILE_LOCALE_IDS), expectedIds);
  assert.deepEqual(Object.keys(MOBILE_TRANSLATIONS), expectedIds);
  const english = MOBILE_TRANSLATIONS["en-us"];
  for (const { id, direction, nativeLabel } of MOBILE_LOCALES) {
    const catalog = MOBILE_TRANSLATIONS[id];
    assert.equal(catalog.direction, direction);
    assert.equal(catalog.nativeLabel, nativeLabel);
    for (const family of ["runtimePhrases", "modeLabels", "modes", "shell", "plurals"]) {
      assert.deepEqual(Object.keys(catalog[family]).sort(), Object.keys(english[family]).sort(), `${id}/${family}`);
    }
    assert.equal(Object.keys(catalog.modes).length, 12);
    for (const [mode, { name }] of Object.entries(catalog.modes)) assert.equal(catalog.modeLabels[mode], name);
    for (const key of [
      "tap_to_pause", "safety", "safety_disclaimer", "close_settings", "toggle_theme",
      "session_duration_aria", "speed_valuetext", "language", "use_device_language",
    ]) {
      assert.ok(catalog.runtimePhrases[`ui.${key}`]?.trim(), `${id}/ui.${key}`);
    }
    for (const key of [
      "auth_apple_failed", "auth_google_failed", "auth_apple_missing_token", "auth_apple_missing_code",
      "auth_sign_out_failed", "auth_delete_start_failed", "auth_delete_confirm_failed",
      "auth_network_error", "auth_generic_error",
    ]) {
      assert.ok(catalog.shell[key]?.trim(), `${id}/${key}`);
    }
    assert.equal(catalog.runtimePhrases["ui.session_duration_aria"].match(/\{label\}/g)?.length, 1);
    assert.equal(catalog.runtimePhrases["ui.speed_valuetext"].match(/\{n\}/g)?.length, 1);
  }
  assert.equal(english.modes["Coherent Breathing"].description, "Slow, even breathing rhythm (5.5-5.5)");
  assert.equal(english.modes["Physiological Sigh"].description, "Brief pattern for tense moments (double inhale)");
  const japanese = MOBILE_TRANSLATIONS["ja-jp"].modeLabels;
  assert.equal(japanese["Pursed Lip Breathing"], "口すぼめ呼吸");
  assert.equal(japanese["Coherent Breathing"], "コヒーレント呼吸");
  assert.equal(japanese["Physiological Sigh"], "生理的ため息");
});

test("generated catalogs preserve the accents and scripts of their locale sources", () => {
  for (const [locale, field, key, expected] of [
    ["es-es", "runtimePhrases", "ui.mode", "Modo"],
    ["es-es", "runtimePhrases", "ui.session_duration_aria", "Duración de la sesión: {label}"],
    ["pt-br", "runtimePhrases", "ui.safety", "Segurança"],
    ["fr-fr", "runtimePhrases", "ui.safety", "Sécurité"],
    ["de-de", "runtimePhrases", "ui.close_settings", "Einstellungen schließen"],
    ["ja-jp", "runtimePhrases", "ui.safety", "安全について"],
    ["ja-jp", "runtimePhrases", "ui.seconds_per_phase", "1フェーズあたり{n}秒"],
    ["it-it", "shell", "modes", "Modalità"],
    ["nl-nl", "shell", "delete_account_done_title", "Account verwijderd"],
    ["pl-pl", "shell", "just_now", "Przed chwilą"],
    ["sv-se", "runtimePhrases", "ui.language", "Språk"],
  ]) {
    assert.equal(MOBILE_TRANSLATIONS[locale][field][key], expected);
  }
  assert.doesNotMatch(JSON.stringify(MOBILE_TRANSLATIONS), /\uFFFD|Ã[\x80-\xBF]|Â[\x80-\xBF]|â€/u);
});

test("Polish plurals distinguish one, few, many, and fractional counts", () => {
  for (const [count, minutes, sessions] of [
    [1, "1 minuta spokoju", "1 sesja"],
    [2, "2 minuty spokoju", "2 sesje"],
    [5, "5 minut spokoju", "5 sesji"],
    [12, "12 minut spokoju", "12 sesji"],
    [22, "22 minuty spokoju", "22 sesje"],
    [1.5, "1,5 minuty spokoju", "1,5 sesji"],
  ]) {
    assert.equal(formatMobilePlural("pl-pl", "minutes_of_calm", count), minutes);
    assert.equal(formatMobilePlural("pl-pl", "sessions_count", count), sessions);
  }
  assert.equal(formatMobilePlural("pl-pl", "sessions_keep_headline", 2), "To 2 sesje spokojnego oddechu. Zapisać postępy?");
  assert.equal(formatMobilePlural("en-us", "sessions_count", 1), "1 session");
  assert.equal(formatMobilePlural("ja-jp", "sessions_count", 1), "1回のセッション");
});

test("mobile plural formatting falls back when locale-aware Intl is unavailable", () => {
  const fallback = {};
  runInNewContext(generatedCode, { exports: fallback, Intl: {} });
  assert.equal(fallback.formatMobilePlural("en-us", "sessions_count", 1), "1 session");
  assert.equal(fallback.formatMobilePlural("en-us", "sessions_count", 2), "2 sessions");
  assert.equal(fallback.formatMobilePlural("ja-jp", "sessions_count", 1), "1回のセッション");
});

test("Expo locale files retain the brand and localize microphone and write-only Health explanations", async () => {
  const descriptions = new Set();
  for (const { language } of MOBILE_LOCALES) {
    const locale = await readJson(join(root, "apps/mobile/locales", `${language}.json`));
    assert.deepEqual(Object.keys(locale), ["ios"]);
    const strings = locale.ios;
    assert.deepEqual(Object.keys(strings).sort(), ["CFBundleDisplayName", "NSHealthShareUsageDescription", "NSHealthUpdateUsageDescription", "NSMicrophoneUsageDescription"]);
    assert.equal(strings.CFBundleDisplayName, "Deep Breathing");
    assert.ok(strings.NSMicrophoneUsageDescription.startsWith(language === "pt" ? "O Deep Breathing" : "Deep Breathing"));
    assert.ok(strings.NSMicrophoneUsageDescription.length > strings.CFBundleDisplayName.length);
    assert.ok(strings.NSHealthUpdateUsageDescription.length > 20);
    assert.equal(strings.NSHealthShareUsageDescription, strings.NSHealthUpdateUsageDescription);
    descriptions.add(strings.NSMicrophoneUsageDescription);
  }
  assert.equal(descriptions.size, 10);
  const { expo } = await readJson(join(root, "apps/mobile/app.json"));
  const [, audio] = expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === "expo-audio");
  const english = await readJson(join(root, "apps/mobile/locales/en.json"));
  assert.equal(english.ios.NSMicrophoneUsageDescription, audio.microphonePermission);
  assert.equal(english.ios.NSHealthUpdateUsageDescription, expo.ios.infoPlist.NSHealthUpdateUsageDescription);
  assert.equal(expo.ios.entitlements["com.apple.developer.healthkit"], true);
  assert.equal(english.ios.NSHealthShareUsageDescription, expo.ios.infoPlist.NSHealthShareUsageDescription);
});

test("legacy and pipeline catalogs reject stale source hashes and changed placeholders", async () => {
  const locales = await readLocales();
  const manifest = await readJson(englishPath);
  const stale = structuredClone(manifest);
  stale.families.mobile.shell.messages["/auth_apple_failed"].sha256 = "stale";
  await assert.rejects(compileLocale(locales.find(({ id }) => id === "es-es"), stale), /auth_apple_failed: stale sourceHash/);
  const changed = structuredClone(manifest);
  changed.families["runtime-phrases"].phrases.messages["/ui.session_duration_aria"].text = "Session duration {duration}";
  await assert.rejects(compileLocale(locales.find(({ id }) => id === "pl-pl"), changed), /ui\.session_duration_aria: interpolation differ/);
});

const bannedClaims = {
  "en-us": /panic reset|respiratory health|focus & stress reduction|sleep & deep relaxation|blood pressure|heart[- ]rate balance|cures?\b|treats? insomnia/i,
  "es-es": /reinicio del pánico|salud respiratoria|presión arterial|variabilidad (?:de la )?frecuencia cardíaca|cura(?:r)? el insomnio/i,
  "pt-br": /rein[ií]cio do pânico|saúde respiratória|pressão arterial|variabilidade da frequência cardíaca|trata(?:r)? a insônia/i,
  "fr-fr": /anti-panique|santé respiratoire|pression artérielle|variabilité (?:de la )?fréquence cardiaque|trait(?:e|er) l’insomnie/i,
  "de-de": /panik[- ]?reset|atemwegsgesundheit|blutdruck|herzfrequenzvariabilität|schlaflosigkeit (?:behandeln|heilen)/i,
  "ja-jp": /酔った唇|血圧|心拍変動|不眠症|パニック(?:解消|リセット)|呼吸器の健康/u,
  "it-it": /anti[- ]?panico|salute respiratoria|pressione sanguigna|variabilità (?:della )?frequenza cardiaca|cur[ae] l’insonnia/i,
  "nl-nl": /paniekreset|gezonde luchtwegen|bloeddruk|hartslagvariabiliteit|slapeloosheid (?:verhelpen|behandelen)/i,
  "pl-pl": /reset paniki|zdrowie układu oddechowego|ciśnienie krwi|zmienność rytmu serca|leczy bezsenność/i,
  "sv-se": /panikåterställning|andningshälsa|blodtryck|hjärtfrekvensvariabilitet|behandlar sömnlöshet/i,
};

function displayStrings(value) {
  return typeof value === "string" ? [value] : Object.values(value).flatMap(displayStrings);
}

test("all locale display strings omit banned health claims and the excluded technique name", () => {
  for (const [id, catalog] of Object.entries(MOBILE_TRANSLATIONS)) {
    const strings = displayStrings(catalog).join("\n");
    assert.doesNotMatch(strings, /wim\s*hof|\bHRV\b|\bFDA[- ]cleared\b/iu, id);
    assert.doesNotMatch(strings, bannedClaims[id], id);
  }
});

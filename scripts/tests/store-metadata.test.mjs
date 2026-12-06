import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { validateStoreMetadata, validateStoreMetadataDirectory } from "../appstore/validate-store-metadata.mjs";

const sourceDirectory = new URL("../../docs/appstore/localizations/", import.meta.url);
const script = new URL("../appstore/validate-store-metadata.mjs", import.meta.url);

function load(ascLocale) {
  return JSON.parse(readFileSync(new URL(`${ascLocale}.json`, sourceDirectory), "utf8"));
}

function expectError(metadata, pattern, message) {
  const errors = validateStoreMetadata(metadata, metadata.ascLocale);
  assert.match(errors.join("\n"), pattern, message);
}

function copyTree(t) {
  const directory = mkdtempSync(join(tmpdir(), "dbe-store-metadata-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  cpSync(sourceDirectory, directory, { recursive: true });
  return directory;
}

test("the CLI validates all eleven storefronts from another working directory", () => {
  const output = execFileSync(process.execPath, [fileURLToPath(script)], { cwd: tmpdir(), encoding: "utf8" });
  assert.match(output, /Store metadata valid for 11 storefronts/);
});

test("limits count NFC code points and reject raw decomposed or malformed Unicode", () => {
  const metadata = load("en-US");
  metadata.version.promotionalText = "🫧".repeat(170);
  assert.deepEqual(validateStoreMetadata(metadata, "en-US"), []);
  metadata.version.promotionalText += "x";
  expectError(metadata, /version\.promotionalText: must be at most 170 NFC code points/);

  const french = load("fr-FR");
  french.screenshots["01-active-box-session"].subtitle += " Cafe\u0301";
  expectError(french, /screenshots\.01-active-box-session\.subtitle: must be NFC-normalized/);
  french.playStore.shortDescription = "\ud800";
  expectError(french, /playStore\.shortDescription: must be well-formed Unicode/);
});

test("the App Store and Play field limits and approved brand are enforced", () => {
  const metadata = load("en-US");
  metadata.appInfo.name = "x".repeat(31);
  metadata.appInfo.subtitle = "x".repeat(31);
  metadata.version.description += "x".repeat(4000);
  metadata.version.whatsNew = "x".repeat(4001);
  metadata.playStore.title = "x".repeat(31);
  metadata.playStore.shortDescription = "x".repeat(81);
  metadata.playStore.fullDescription += "x".repeat(4000);
  for (const [field, limit] of Object.entries({
    "appInfo.name": 30, "appInfo.subtitle": 30, "version.description": 4000, "version.whatsNew": 4000,
    "playStore.title": 30, "playStore.shortDescription": 80, "playStore.fullDescription": 4000,
  })) {
    assert.ok(validateStoreMetadata(metadata, "en-US").includes(`en-US.json ${field}: must be at most ${limit} NFC code points`));
  }
  expectError(metadata, /appInfo\.name: must use the approved Deep Breathing name/);
});

test("the Japanese keyword cap allows 100 UTF-8 bytes and rejects 101", () => {
  const metadata = load("ja");
  metadata.version.keywords = `${"あ".repeat(32)},xyz`;
  assert.equal(Buffer.byteLength(metadata.version.keywords), 100);
  assert.deepEqual(validateStoreMetadata(metadata, "ja"), []);
  metadata.version.keywords += "z";
  expectError(metadata, /version\.keywords: must be at most 100 UTF-8 bytes/);
});

test("keywords reject duplicate tokens, accent or case variants, and malformed separators", () => {
  const english = load("en-US");
  english.version.keywords = "guided Calm,BOX,4-7-8,meditation, meditation,";
  expectError(english, /version\.keywords: use non-empty comma-separated entries/);
  expectError(english, /version\.keywords: contains duplicate keyword entries/);
  expectError(english, /version\.keywords: duplicates name\/subtitle tokens: calm, box, 4, 7, 8/);
  english.version.keywords = "sleepiness,breathwork";
  assert.deepEqual(validateStoreMetadata(english, "en-US"), []);

  const spanish = load("es-ES");
  spanish.version.keywords = "RESPIRACION consciente";
  expectError(spanish, /version\.keywords: duplicates name\/subtitle tokens: respiracion/);

  const japanese = load("ja");
  japanese.version.keywords = "睡眠瞑想";
  expectError(japanese, /version\.keywords: duplicates name\/subtitle tokens: 睡眠, 瞑想/);
});

test("canonical HTTPS URLs, locale codes and all screenshot captions are required", () => {
  const metadata = load("es-MX");
  metadata.playLocale = "es-MX";
  metadata.appInfo.privacyPolicyUrl = "http://deepbreathingexercises.com/es/ios-privacy";
  metadata.version.supportUrl = "https://deepbreathingexercises.com/support";
  metadata.version.marketingUrl = "https://deepbreathingexercises.com/es/";
  metadata.screenshots["01-active-box-session"].accent = "MISSING";
  delete metadata.screenshots["06-dark-mode-session"];
  expectError(metadata, /playLocale: must be "es-419"/);
  expectError(metadata, /appInfo\.privacyPolicyUrl: must be the HTTPS URL https:\/\/deepbreathingexercises\.com\/es\/ios-privacy/);
  expectError(metadata, /version\.supportUrl: must be the HTTPS URL https:\/\/deepbreathingexercises\.com\/es\/support/);
  expectError(metadata, /version\.marketingUrl: must be the HTTPS URL https:\/\/deepbreathingexercises\.com\/es/);
  expectError(metadata, /screenshots\.01-active-box-session\.accent: must be a substring of the title/);
  expectError(metadata, /screenshots\.06-dark-mode-session: must be an object/);
});

test("localized timers, disclaimer and iOS privacy paragraph must appear in the descriptions", () => {
  const metadata = load("ja");
  metadata.version.description = metadata.version.description
    .replace("1分、3分、5分、10分", "1分、3分、10分")
    .replace("医療従事者にご相談ください", "ご自身で判断してください")
    .replace("利用状況の分析データを収集せず", "利用状況の分析データを収集し");
  expectError(metadata, /version\.description: must list the 1, 3, 5, and 10 minute choices/);
  expectError(metadata, /version\.description: must include the localized non-medical disclaimer/);
  expectError(metadata, /version\.description: must include the localized iOS no-analytics and no-tracking privacy paragraph/);
});

test("store copy rejects health claims and unsupported timer wording across languages and fields", () => {
  const cases = {
    "en-US": ["Wim Hof", "Science‑backed", "Clinically proven", "Scientifically proven", "FDA-cleared", "cure", "treat insomnia", "lowers blood pressure", "panic reset", "open-ended", "30s"],
    ja: ["ウィム・ホフ", "科学的根拠に基づく", "臨床試験で効果が証明", "ＦＤＡ承認", "不眠症を治療", "血圧を下げる", "パニックリセット", "時間制限なし", "３０秒"],
    "es-ES": ["respaldado por la ciencia", "trata el insomnio", "baja la presión arterial", "duración ilimitada", "30 segundos"],
    "es-MX": ["comprobado clínicamente", "resetea el pánico", "sin temporizador"],
    "de-DE": ["wissenschaftlich belegt", "senkt den Blutdruck", "Panikreset", "ohne Zeitlimit", "30 Sekunden"],
    "fr-FR": ["fondé sur la science", "traite l’insomnie", "réduit la tension artérielle", "durée illimitée", "30 secondes"],
    "pt-BR": ["cientificamente comprovado", "trata a insônia", "reduz a pressão arterial", "sem limite de tempo", "30 segundos"],
    it: ["clinicamente dimostrato", "trattamento dell’insonnia", "abbassa la pressione arteriosa", "durata illimitata", "30 secondi"],
    "nl-NL": ["wetenschappelijk bewezen", "behandelt slapeloosheid", "verlaagt je bloeddruk", "zonder tijdslimiet", "30 seconden"],
    pl: ["naukowo potwierdzone", "leczenie bezsenności", "obniża ciśnienie krwi", "bez limitu czasu", "30 sekund"],
    sv: ["vetenskapligt bevisad", "behandlar sömnlöshet", "sänker blodtrycket", "utan tidsgräns", "30 sekunder"],
  };
  for (const [locale, phrases] of Object.entries(cases)) {
    for (const phrase of phrases) {
      const metadata = load(locale);
      metadata.screenshots["02-mode-library-sheet"].subtitle = phrase;
      expectError(metadata, /screenshots\.02-mode-library-sheet\.subtitle: disallowed store wording/, `${locale} should reject ${phrase}`);
    }
  }
  const metadata = load("en-US");
  metadata.playStore.shortDescription = "Clinically proven guided breathing";
  metadata.version.whatsNew = "Now with a Panic Reset mode";
  expectError(metadata, /playStore\.shortDescription: disallowed store wording/);
  expectError(metadata, /version\.whatsNew: disallowed store wording/);
});

test("regional copy must differ even if keyword order or description whitespace changes", (t) => {
  const directory = copyTree(t);
  const spain = load("es-ES");
  const mexico = load("es-MX");
  mexico.version.description = spain.version.description.replaceAll("\n", "\r\n");
  mexico.version.keywords = spain.version.keywords.split(",").reverse().join(",");
  writeFileSync(join(directory, "es-MX.json"), JSON.stringify(mexico));
  const errors = validateStoreMetadataDirectory(directory);
  assert.ok(errors.includes("es-MX.json version.description: must differ from es-ES"));
  assert.ok(errors.includes("es-MX.json version.keywords: must differ from es-ES"));
});

test("directory validation reports corrupt, missing, and unexpected storefronts", (t) => {
  const directory = copyTree(t);
  writeFileSync(join(directory, "ja.json"), Buffer.from([0xff]));
  rmSync(join(directory, "it.json"));
  writeFileSync(join(directory, "ko.json"), "{}");
  const errors = validateStoreMetadataDirectory(directory).join("\n");
  assert.match(errors, /ja\.json: .*UTF-8/iu);
  assert.match(errors, /it\.json: required storefront file is missing/u);
  assert.match(errors, /ko\.json: unexpected storefront file/u);
});

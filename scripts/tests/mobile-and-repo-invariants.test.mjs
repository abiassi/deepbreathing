import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function walkFiles(dir, predicate) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".next" || entry.name === "ios") continue;
      results.push(...walkFiles(full, predicate));
    } else if (predicate(full)) {
      results.push(full);
    }
  }
  return results;
}

test("Android release identity, adaptive icons and permissions are configured", () => {
  const mobile = path.join(ROOT, "apps/mobile");
  const { expo: { android } } = JSON.parse(fs.readFileSync(path.join(mobile, "app.json"), "utf8"));
  assert.equal(android.package, "com.deepbreathing.app");
  assert.ok(Number.isInteger(android.versionCode) && android.versionCode > 0 && android.versionCode <= 2100000000);
  assert.match(android.adaptiveIcon.backgroundColor, /^#[0-9a-f]{6}$/i);
  for (const key of ["foregroundImage", "monochromeImage"]) {
    const asset = android.adaptiveIcon[key];
    assert.ok(fs.statSync(path.resolve(mobile, asset)).isFile(), `Missing Android ${key}: ${asset}`);
  }
  for (const permission of ["android.permission.VIBRATE", "android.permission.WAKE_LOCK"]) {
    assert.ok(android.permissions.includes(permission), `Missing ${permission}`);
    assert.ok(!android.blockedPermissions.includes(permission), `Blocked ${permission}`);
  }
});

test("Android preview is an internal APK and production is an auto-incremented Play bundle", () => {
  const { build, cli } = JSON.parse(fs.readFileSync(path.join(ROOT, "apps/mobile/eas.json"), "utf8"));
  assert.equal(build.preview.distribution, "internal");
  assert.equal(build.preview.android.buildType, "apk");
  assert.equal(build.production.distribution ?? "store", "store");
  assert.equal(build.production.android.buildType, "app-bundle");
  assert.equal(build.production.autoIncrement, true);
  assert.equal(cli.appVersionSource, "remote");
});

test("iOS localization keeps expo-localization supportedLocales and app.json locales in parity", () => {
  const appJsonPath = path.join(ROOT, "apps/mobile/app.json");
  const appJson = JSON.parse(fs.readFileSync(appJsonPath, "utf8"));
  const expo = appJson.expo;

  const plistLocales = Object.keys(expo.locales ?? {}).sort();
  assert.ok(plistLocales.length > 0, "apps/mobile/app.json expo.locales must not be empty");
  for (const [lang, relPath] of Object.entries(expo.locales ?? {})) {
    const resolved = path.resolve(path.dirname(appJsonPath), relPath);
    assert.ok(fs.existsSync(resolved), `Missing InfoPlist localization file for "${lang}": ${relPath}`);
  }

  const locPlugin = (expo.plugins ?? []).find(
    (plugin) => Array.isArray(plugin) && plugin[0] === "expo-localization",
  );
  assert.ok(locPlugin, "apps/mobile/app.json must configure the expo-localization plugin");
  const iosSupported = (locPlugin[1]?.supportedLocales?.ios ?? [])
    .map((tag) => tag.toLowerCase().split("-")[0])
    .sort();
  assert.deepEqual(
    iosSupported,
    plistLocales,
    "expo-localization supportedLocales.ios base languages must match expo.locales keys 1:1",
  );
});

test("iOS enables background audio and Sign in with Apple", () => {
  const { expo } = JSON.parse(fs.readFileSync(path.join(ROOT, "apps/mobile/app.json"), "utf8"));
  assert.deepEqual(expo.ios.infoPlist.UIBackgroundModes, ["audio"]);
  assert.equal(expo.ios.usesAppleSignIn, true);
  assert.ok(
    expo.plugins.some((plugin) => (Array.isArray(plugin) ? plugin[0] : plugin) === "expo-apple-authentication"),
    "Sign in with Apple requires the expo-apple-authentication plugin",
  );
});

test("mobile bundle preserves no-OTA, symbol stripping, codec exclusion, and lucide-react import boundary", () => {
  const mobilePkg = JSON.parse(fs.readFileSync(path.join(ROOT, "apps/mobile/package.json"), "utf8"));
  assert.equal(
    mobilePkg.dependencies?.["expo-updates"],
    undefined,
    "expo-updates must not be installed (no OTA; ship locales in native binary)",
  );

  const appJson = JSON.parse(fs.readFileSync(path.join(ROOT, "apps/mobile/app.json"), "utf8"));
  const plugins = appJson.expo?.plugins ?? [];
  assert.ok(
    plugins.includes("./plugins/withStripFrameworkSymbols"),
    "apps/mobile/app.json must retain ./plugins/withStripFrameworkSymbols",
  );
  const audioPlugin = plugins.find(
    (plugin) => Array.isArray(plugin) && plugin[0] === "react-native-audio-api",
  );
  assert.ok(audioPlugin, "apps/mobile/app.json must configure react-native-audio-api");
  assert.equal(audioPlugin[1]?.disableFFmpeg, true, "react-native-audio-api must keep disableFFmpeg: true");
  assert.equal(
    audioPlugin[1]?.disableStaticExternalLibs,
    true,
    "react-native-audio-api must keep disableStaticExternalLibs: true",
  );

  const allowedLucideFile = path.join(ROOT, "apps/mobile/src/components/breathing-web/icons.ts");
  const mobileSrcFiles = walkFiles(
    path.join(ROOT, "apps/mobile/src"),
    (file) => /\.(ts|tsx|js|jsx|mjs)$/.test(file),
  );
  const offenders = [];
  for (const file of mobileSrcFiles) {
    if (file === allowedLucideFile) continue;
    const text = fs.readFileSync(file, "utf8");
    if (/from\s+["']lucide-react["']/.test(text)) {
      offenders.push(path.relative(ROOT, file));
    }
  }
  assert.deepEqual(
    offenders,
    [],
    `Import icons from apps/mobile/src/components/breathing-web/icons.ts instead of 'lucide-react' directly: ${offenders.join(", ")}`,
  );
});

test("scripts do not reintroduce dead Google/Bing ping or request_indexing endpoints", () => {
  const scriptFiles = walkFiles(
    path.join(ROOT, "scripts"),
    (file) => /\.(mjs|js|ts)$/.test(file) && !file.includes(`${path.sep}tests${path.sep}`),
  );
  const forbidden = [/google\.com\/ping/i, /bing\.com\/ping/i, /\brequest_indexing\b/];
  const hits = [];
  for (const file of scriptFiles) {
    const text = fs.readFileSync(file, "utf8");
    for (const pattern of forbidden) {
      if (pattern.test(text)) {
        hits.push(`${path.relative(ROOT, file)} matches ${pattern}`);
      }
    }
  }
  assert.deepEqual(hits, [], `Dead indexing endpoint reintroduced:\n${hits.join("\n")}`);
});

test("static OG font module stays within bundle size budget (no multi-MiB TTFs checked in)", () => {
  const ogFontsStatic = path.join(ROOT, "src/lib/og-fonts-static.ts");
  if (!fs.existsSync(ogFontsStatic)) return;
  const bytes = fs.statSync(ogFontsStatic).size;
  assert.ok(
    bytes <= 256 * 1024,
    `src/lib/og-fonts-static.ts is ${bytes} bytes (> 256 KiB budget); fetch CJK/large subsets dynamically instead of checking in TTFs.`,
  );
});

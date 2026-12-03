#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import {
  APP_ID, createAscClient, describeTarget, metadataDirectory, parseSyncArgs,
  readApp, readLocalizations, readVersions, resourcePath, selectLocales,
} from "./asc-client.mjs";

const uploadDirectory = fileURLToPath(new URL("../../docs/appstore/screenshots/marketing/asc-upload/", import.meta.url));
const DISPLAY_TYPE = "APP_IPHONE_65";
const MAX_SCREENSHOTS = 10;
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
export const SCREENSHOT_WIDTH = 1284;
export const SCREENSHOT_HEIGHT = 2778;

export function inspectScreenshot(bytes, fileName) {
  if (bytes.length < 45 || !bytes.subarray(0, 8).equals(PNG_SIGNATURE)
      || bytes.readUInt32BE(8) !== 13 || bytes.toString("ascii", 12, 16) !== "IHDR") {
    throw new Error(`${fileName} is not a valid PNG.`);
  }
  if (bytes.readUInt32BE(16) !== SCREENSHOT_WIDTH || bytes.readUInt32BE(20) !== SCREENSHOT_HEIGHT) {
    throw new Error(`${fileName} must be ${SCREENSHOT_WIDTH}×${SCREENSHOT_HEIGHT}.`);
  }
  if (bytes[24] !== 8 || bytes[25] !== 2) throw new Error(`${fileName} must be 24-bit RGB PNG (color type 2).`);

  let hasImage = false;
  for (let offset = 33; offset + 12 <= bytes.length;) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    const next = offset + 12 + length;
    if (next > bytes.length) break;
    if (type === "tRNS") throw new Error(`${fileName} must be opaque.`);
    if (type === "IDAT" && length) hasImage = true;
    if (type === "IEND" && length === 0 && next === bytes.length && hasImage) {
      return createHash("md5").update(bytes).digest("hex");
    }
    offset = next;
  }
  throw new Error(`${fileName} is an incomplete PNG.`);
}

function readLocalScreenshots(directory, locale) {
  const folder = join(directory, locale);
  const files = readdirSync(folder).filter((name) => /\.png$/i.test(name)).sort();
  if (files.length !== 6 || files.some((file, index) => !file.startsWith(`0${index + 1}-`))) {
    throw new Error(`${locale} must contain exactly six PNGs numbered 01 through 06.`);
  }
  return files.map((fileName) => {
    const bytes = readFileSync(join(folder, fileName));
    return { fileName, bytes, md5: inspectScreenshot(bytes, `${locale}/${fileName}`) };
  });
}

function deliveryState(record) {
  return record?.attributes?.assetDeliveryState?.state ?? null;
}

async function readScreenshotSet(client, localization) {
  if (!localization) return { setId: null, screenshots: [] };
  const sets = await client.collection(resourcePath("appStoreVersionLocalizations", localization.id, "appScreenshotSets"), {
    "filter[screenshotDisplayType]": DISPLAY_TYPE, limit: 200,
  });
  const matching = sets.filter(({ attributes }) => attributes?.screenshotDisplayType === DISPLAY_TYPE);
  if (matching.length > 1) throw new Error("App Store Connect returned duplicate iPhone 6.5-inch screenshot sets.");
  const [set] = matching;
  if (!set) return { setId: null, screenshots: [] };

  const [screenshots, order] = await Promise.all([
    client.collection(resourcePath("appScreenshotSets", set.id, "appScreenshots"), { limit: 200 }),
    client.collection(resourcePath("appScreenshotSets", set.id, "relationships/appScreenshots"), { limit: 200 }),
  ]);
  const byId = new Map(screenshots.map((shot) => [shot.id, shot]));
  if (order.length !== byId.size || order.some(({ id }) => !byId.has(id))) {
    throw new Error("App Store Connect screenshot order changed while reading the set.");
  }
  return {
    setId: set.id,
    screenshots: order.map(({ id }, index) => {
      const shot = byId.get(id);
      return {
        id, position: index + 1, fileName: shot.attributes?.fileName ?? null,
        md5: shot.attributes?.sourceFileChecksum?.toLowerCase() ?? null, state: deliveryState(shot),
      };
    }),
  };
}

function planScreenshots(locale, localization, local, { setId, screenshots }) {
  const unmatched = new Set(screenshots);
  const matches = local.map(({ md5 }) => {
    const match = [...unmatched].find((shot) => shot.state === "COMPLETE" && shot.md5 === md5);
    unmatched.delete(match);
    return match;
  });
  const replacements = new Map();
  for (const shot of unmatched) {
    if (shot.position <= local.length && !matches[shot.position - 1]) {
      replacements.set(shot.position, shot);
      unmatched.delete(shot);
    }
  }
  const remaining = [...unmatched];
  const frames = local.map(({ fileName, md5 }, index) => {
    const position = index + 1;
    const match = matches[index];
    if (match) return { position, fileName, md5, action: "skip", existing: match };
    const existing = replacements.get(position) ?? remaining.shift();
    return { position, fileName, md5, action: existing ? "replace" : "create", existing: existing ?? null };
  });
  return {
    locale, localizationId: localization?.id ?? null, setId, displayType: DISPLAY_TYPE,
    liveCount: screenshots.length, desiredCount: local.length, frames, remove: remaining,
    updateOrder: screenshots.length !== local.length || frames.some(({ action, existing, position }) =>
      action !== "skip" || existing.position !== position),
  };
}

function requireId(data, label) {
  if (typeof data?.id !== "string" || !data.id) throw new Error(`App Store Connect did not return a ${label} ID.`);
  return data.id;
}

function uploadOperations(record, fileSize) {
  const operations = record.attributes?.uploadOperations;
  if (!Array.isArray(operations) || !operations.length) throw new Error("App Store Connect did not return upload operations.");
  let nextOffset = 0;
  for (const { offset, length } of [...operations].sort((a, b) => a.offset - b.offset)) {
    if (offset !== nextOffset || !Number.isSafeInteger(length) || length <= 0 || offset + length > fileSize) {
      throw new Error("App Store Connect returned invalid upload byte ranges.");
    }
    nextOffset += length;
  }
  if (nextOffset !== fileSize) throw new Error("App Store Connect upload byte ranges do not cover the screenshot.");
  return operations;
}

async function uploadScreenshot(client, setId, screenshot, wait) {
  const { bytes, fileName, md5 } = screenshot;
  const type = "appScreenshots";
  const { data } = await client.write("POST", "/v1/appScreenshots", {
    data: {
      type, attributes: { fileName, fileSize: bytes.length },
      relationships: { appScreenshotSet: { data: { type: "appScreenshotSets", id: setId } } },
    },
  });
  const id = requireId(data, "reserved screenshot");
  for (const operation of uploadOperations(data, bytes.length)) {
    await client.uploadPart(operation, bytes.subarray(operation.offset, operation.offset + operation.length));
  }
  const path = resourcePath(type, id);
  await client.write("PATCH", path, { data: { type, id, attributes: { sourceFileChecksum: md5, uploaded: true } } });

  for (let attempt = 0; attempt < 30; attempt++) {
    if (attempt > 0) await wait(2000);
    const { data: asset } = await client.get(path);
    const state = deliveryState(asset);
    if (state === "COMPLETE") {
      if (asset.attributes?.sourceFileChecksum?.toLowerCase() !== md5) {
        throw new Error(`App Store Connect checksum does not match ${fileName}.`);
      }
      return id;
    }
    if (state === "FAILED") throw new Error(`App Store Connect failed to process ${fileName}.`);
  }
  throw new Error(`App Store Connect did not finish processing ${fileName} within the polling window.`);
}

function checkWritable(plan) {
  if (!plan.localizationId) throw new Error(`${plan.locale} has no version localization. Apply metadata before screenshots.`);
  if (plan.liveCount >= MAX_SCREENSHOTS && plan.frames.some(({ action }) => action !== "skip")) {
    throw new Error(`${plan.locale} already has the maximum of ${MAX_SCREENSHOTS} screenshots. A replacement needs one free slot.`);
  }
}

async function applyScreenshots(client, plan, local, wait) {
  if (!plan.updateOrder) return;
  let { setId } = plan;
  if (!setId) {
    const { data } = await client.write("POST", "/v1/appScreenshotSets", {
      data: {
        type: "appScreenshotSets", attributes: { screenshotDisplayType: DISPLAY_TYPE },
        relationships: { appStoreVersionLocalization: { data: { type: "appStoreVersionLocalizations", id: plan.localizationId } } },
      },
    });
    setId = requireId(data, "screenshot set");
  }
  const orderedIds = [];
  for (const [index, { action, existing }] of plan.frames.entries()) {
    if (action === "skip") {
      orderedIds.push(existing.id);
    } else {
      orderedIds.push(await uploadScreenshot(client, setId, local[index], wait));
      if (action === "replace") await client.write("DELETE", resourcePath("appScreenshots", existing.id));
    }
  }
  for (const { id } of plan.remove) await client.write("DELETE", resourcePath("appScreenshots", id));
  await client.write("PATCH", resourcePath("appScreenshotSets", setId, "relationships/appScreenshots"), {
    data: orderedIds.map((id) => ({ type: "appScreenshots", id })),
  });
}

export async function syncScreenshots(args = [], {
  directory = uploadDirectory, storefrontDirectory = metadataDirectory,
  appId = APP_ID, clientOptions, wait = sleep,
} = {}) {
  const options = parseSyncArgs(args);
  const locales = selectLocales(storefrontDirectory, options.locales);
  const local = new Map(locales.map((locale) => [locale, readLocalScreenshots(directory, locale)]));
  const client = createAscClient({ ...clientOptions, allowWrites: options.apply });
  const app = await readApp(client, appId);
  const version = await readVersions(client, appId);
  const localizations = await readLocalizations(client, "appStoreVersions", version.target, "appStoreVersionLocalizations");
  const plans = await Promise.all(locales.map(async (locale) => {
    const localization = localizations.get(locale);
    const remote = await readScreenshotSet(client, localization);
    return planScreenshots(locale, localization, local.get(locale), remote);
  }));
  if (options.apply) {
    if (!version.target?.editable) throw new Error(`Screenshot apply requires an editable iOS version. ${describeTarget("iOS version", version.target)}`);
    for (const plan of plans) checkWritable(plan);
    for (const plan of plans) await applyScreenshots(client, plan, local.get(plan.locale), wait);
  }
  return { mode: options.apply ? "apply" : "dry-run", app, version, plans };
}

function summarize(result) {
  const lines = [
    `${result.mode} for ${result.app.name} (${result.app.id}, ${result.app.bundleId})`,
    describeTarget("iOS version", result.version.target),
  ];
  for (const plan of result.plans) {
    const location = plan.setId ? `set ${plan.setId}` : plan.localizationId ? "create set" : "version localization missing";
    lines.push(`${plan.locale} ${plan.displayType}: ${location}, ${plan.liveCount} → ${plan.desiredCount} screenshots`);
    for (const { position, action, fileName, md5, existing } of plan.frames) {
      const live = existing ? `; live #${existing.position} ${existing.id} MD5 ${existing.md5 ?? "unavailable"}` : "";
      lines.push(`  #${position} ${action} ${fileName} (MD5 ${md5}${live})`);
    }
    for (const { id, position } of plan.remove) lines.push(`  Remove extra live #${position} ${id}`);
    lines.push(`  Order: ${plan.updateOrder ? "set to the positions above" : "keep"}`);
  }
  return lines.join("\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  syncScreenshots(args).then((result) => {
    console.log(args.includes("--json") ? JSON.stringify(result, null, 2) : summarize(result));
  }).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

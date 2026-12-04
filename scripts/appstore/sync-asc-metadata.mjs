#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  APP_ID, createAscClient, describeTarget, metadataDirectory, parseSyncArgs,
  readApp, readAppInfos, readLocalizations, readVersions, resourcePath, selectLocales,
} from "./asc-client.mjs";
import { validateStoreMetadata, validateStoreMetadataDirectory } from "./validate-store-metadata.mjs";

const groups = {
  appInfo: {
    parent: "appInfo",
    type: "appInfoLocalizations",
    fields: ["name", "subtitle", "privacyPolicyUrl"],
    read: readAppInfos,
  },
  version: {
    parent: "appStoreVersion",
    type: "appStoreVersionLocalizations",
    fields: ["description", "keywords", "promotionalText", "whatsNew", "supportUrl", "marketingUrl"],
    read: readVersions,
  },
};

function planLocalizations(fields, group, local, remote) {
  return [...local].map(([locale, metadata]) => {
    const existing = remote.get(locale);
    const changes = {};
    for (const field of fields) {
      const current = existing?.attributes?.[field] ?? null;
      const desired = metadata[group][field];
      if (current !== desired) changes[field] = { current, desired };
    }
    const action = existing ? (Object.keys(changes).length ? "update" : "skip") : "create";
    return { locale, id: existing?.id ?? null, action, changes };
  });
}

async function planGroup(client, appId, group, local) {
  const { parent, type, fields, read } = groups[group];
  const selection = await read(client, appId);
  const localizations = (record) => readLocalizations(client, `${parent}s`, record, type);
  const remote = await localizations(selection.target);
  const published = selection.published?.id === selection.target?.id ? remote : await localizations(selection.published);
  return {
    ...selection,
    existingLocales: [...remote.keys()].sort(),
    publishedLocales: [...published.keys()].sort(),
    localizations: planLocalizations(fields, group, local, remote),
  };
}

async function applyGroup(client, { parent, type }, { target, localizations }) {
  for (const { locale, id, action, changes } of localizations) {
    if (action === "skip") continue;
    const attributes = Object.fromEntries(Object.entries(changes).map(([field, { desired }]) => [field, desired]));
    if (action === "create") {
      const relationship = { data: { type: `${parent}s`, id: target.id } };
      await client.write("POST", `/v1/${type}`, {
        data: { type, attributes: { locale, ...attributes }, relationships: { [parent]: relationship } },
      });
    } else {
      await client.write("PATCH", resourcePath(type, id), { data: { type, id, attributes } });
    }
  }
}

export async function syncMetadata(args = [], {
  directory = fileURLToPath(metadataDirectory), appId = APP_ID, clientOptions,
} = {}) {
  const options = parseSyncArgs(args);
  const errors = validateStoreMetadataDirectory(directory);
  if (errors.length) throw new Error(`Store metadata validation failed:\n${errors.join("\n")}`);
  const locales = selectLocales(directory, options.locales);
  const local = new Map(locales.map((locale) => {
    const data = JSON.parse(readFileSync(resolve(directory, `${locale}.json`), "utf8"));
    errors.push(...validateStoreMetadata(data, locale));
    return [locale, data];
  }));
  if (errors.length) throw new Error(`Store metadata validation failed:\n${errors.join("\n")}`);
  const client = createAscClient({ ...clientOptions, allowWrites: options.apply });
  const app = await readApp(client, appId);
  const [appInfo, version] = await Promise.all([
    planGroup(client, appId, "appInfo", local),
    planGroup(client, appId, "version", local),
  ]);
  let resolvedVersion = version;
  if (options.apply) {
    if (!appInfo.target?.editable || !version.target?.editable) {
      throw new Error(`Metadata apply requires editable app info and iOS version. ${describeTarget("App info", appInfo.target)} ${describeTarget("iOS version", version.target)}`);
    }
    await applyGroup(client, groups.appInfo, appInfo);
    if (appInfo.localizations.some(({ action }) => action === "create")) {
      const refreshedRemote = await readLocalizations(
        client,
        `${groups.version.parent}s`,
        version.target,
        groups.version.type,
      );
      resolvedVersion = {
        ...version,
        existingLocales: [...refreshedRemote.keys()].sort(),
        localizations: planLocalizations(groups.version.fields, "version", local, refreshedRemote),
      };
    }
    await applyGroup(client, groups.version, resolvedVersion);
  }
  return { mode: options.apply ? "apply" : "dry-run", app, appInfo, version: resolvedVersion };
}

function summarize(result) {
  const lines = [`${result.mode} for ${result.app.name} (${result.app.id}, ${result.app.bundleId})`];
  for (const [label, group] of [["App info", result.appInfo], ["iOS version", result.version]]) {
    lines.push(describeTarget(label, group.target));
    lines.push(`  Available records: ${group.records.map(({ version, state }) => [version, state].filter(Boolean).join(" ")).join(", ") || "none"}`);
    lines.push(`  Existing locales: ${group.existingLocales.join(", ") || "none"}`);
    if (group.published) {
      const record = group.published.version ? `${group.published.version} ${group.published.state}` : group.published.state;
      lines.push(`  Published locales (${record}): ${group.publishedLocales.join(", ") || "none"}`);
    }
    for (const { locale, action, changes } of group.localizations) {
      const fields = Object.keys(changes);
      lines.push(`  ${locale}: ${action}${fields.length ? ` (${fields.join(", ")})` : ""}`);
    }
  }
  return lines.join("\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  syncMetadata(args).then((result) => {
    console.log(args.includes("--json") ? JSON.stringify(result, null, 2) : summarize(result));
  }).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

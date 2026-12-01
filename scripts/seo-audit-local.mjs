#!/usr/bin/env node
/**
 * Local technical SEO audit over prerendered Next.js HTML in `.next/server/app`.
 *
 * Replaces Ahrefs Site Audit before deploy: checks canonicals, hreflang
 * reciprocity, titles/descriptions (missing/duplicates/doubled-brand/lengths),
 * H1s, robots noindex hygiene, JSON-LD validity, broken internal links, and
 * `?duration=` nofollow enforcement across every English and localized route.
 *
 * Usage:
 *   pnpm exec next build && node scripts/seo-audit-local.mjs
 *   node scripts/seo-audit-local.mjs --strict    # fail on warnings too
 *   node scripts/seo-audit-local.mjs --json      # machine-readable output
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { DEFAULT_EXCLUDED_ROUTES } from "../src/lib/seo/sitemap-routes.mjs";

const require = createRequire(import.meta.url);
const SITE_URL = "https://deepbreathingexercises.com";
const ROOT = process.cwd();
const APP_BUILD_DIR = path.join(ROOT, ".next", "server", "app");
const APP_PATHS_MANIFEST = path.join(ROOT, ".next", "server", "app-paths-manifest.json");
const PUBLIC_DIR = path.join(ROOT, "public");

const localesConfig = JSON.parse(
  readFileSync(path.join(ROOT, "src", "i18n", "locales.json"), "utf8"),
);
const LOCALE_HTML_LANG = Object.fromEntries(
  localesConfig.locales.map((locale) => [
    locale.routePrefix || "en",
    locale.routePrefix ? [locale.htmlLang] : ["en", locale.htmlLang],
  ]),
);
const LOCALE_PREFIXES = Object.keys(LOCALE_HTML_LANG).filter((k) => k !== "en");
const EXCLUDED_BASE_ROUTES = new Set(DEFAULT_EXCLUDED_ROUTES);
const IGNORED_HTML_FILES = new Set(["_not-found.html", "404.html", "500.html"]);
const DYNAMIC_ALLOWED_PREFIXES = ["/api/", "/embed/", "/og/", "/avatar/", "/_next/"];
const RUNTIME_ROUTE_PATHS = new Set(["/sitemap.xml", "/robots.txt", "/llms.txt", "/og"]);

function decodeHtml(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x2F;/g, "/");
}

function stripTags(html) {
  return decodeHtml(html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
}

function walkFiles(dir, predicate) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, predicate));
    else if (predicate(full, entry.name)) out.push(full);
  }
  return out;
}

function htmlFileToRoute(file) {
  const rel = path.relative(APP_BUILD_DIR, file).replace(/\\/g, "/");
  const withoutGroups = rel
    .split("/")
    .filter((seg) => !(seg.startsWith("(") && seg.endsWith(")")))
    .join("/");
  if (withoutGroups === "index.html") return "/";
  if (withoutGroups.endsWith("/index.html")) {
    return `/${withoutGroups.slice(0, -"/index.html".length)}`;
  }
  return `/${withoutGroups.replace(/\.html$/, "")}`;
}

function splitLocale(route) {
  for (const prefix of LOCALE_PREFIXES) {
    if (route === `/${prefix}`) return { locale: prefix, baseRoute: "/" };
    if (route.startsWith(`/${prefix}/`)) {
      return { locale: prefix, baseRoute: route.slice(prefix.length + 1) };
    }
  }
  return { locale: "en", baseRoute: route };
}

function normalizeComparableUrl(href) {
  try {
    const url = new URL(href, SITE_URL);
    if (url.origin !== SITE_URL) return null;
    url.hash = "";
    url.search = "";
    const pathname = url.pathname === "/" ? "/" : url.pathname.replace(/\/+$/, "");
    return `${url.origin}${pathname}`;
  } catch {
    return null;
  }
}

function normalizeUrlToPath(href) {
  try {
    const url = new URL(href, SITE_URL);
    if (url.origin !== SITE_URL) return null;
    const p = url.pathname === "/" ? "/" : url.pathname.replace(/\/+$/, "");
    return p || "/";
  } catch {
    return null;
  }
}

function parseAttributes(tag) {
  const attrs = {};
  for (const match of tag.matchAll(/([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    attrs[match[1].toLowerCase()] = decodeHtml(match[2] ?? match[3] ?? "");
  }
  return attrs;
}

function extractPageSignals(route, html) {
  const htmlTag = html.match(/<html\b[^>]*>/i)?.[0] ?? "";
  const htmlLang = parseAttributes(htmlTag).lang ?? null;

  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeHtml(titleMatch[1]).trim() : null;

  let description = null;
  let robotsMeta = null;
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = parseAttributes(tag);
    const name = attrs.name?.toLowerCase();
    if (name === "description" && attrs.content != null) description = attrs.content.trim();
    if (name === "robots" && attrs.content != null) robotsMeta = attrs.content.toLowerCase();
  }

  let canonical = null;
  const alternates = [];
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    const attrs = parseAttributes(tag);
    const rel = attrs.rel?.toLowerCase();
    if (rel === "canonical" && attrs.href) canonical = attrs.href.trim();
    if (rel === "alternate" && attrs.hreflang && attrs.href) {
      alternates.push({ hreflang: attrs.hreflang, href: attrs.href.trim() });
    }
  }

  const h1s = [];
  for (const match of html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)) {
    h1s.push(stripTags(match[1]));
  }

  const jsonLdBlocks = [];
  const jsonLdErrors = [];
  for (const match of html.matchAll(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      jsonLdBlocks.push(JSON.parse(match[1]));
    } catch (err) {
      jsonLdErrors.push(`Invalid JSON-LD: ${err.message}`);
    }
  }

  const links = [];
  for (const [tag] of html.matchAll(/<a\b[^>]*>/gi)) {
    const attrs = parseAttributes(tag);
    if (attrs.href) {
      links.push({ href: attrs.href.trim(), rel: (attrs.rel ?? "").toLowerCase() });
    }
  }

  return {
    route,
    htmlLang,
    title,
    description,
    robotsMeta,
    canonical,
    alternates,
    h1s,
    jsonLdBlocks,
    jsonLdErrors,
    links,
    hasNextError: html.includes('id="__next_error__"'),
  };
}

function inspectJsonLdNode(node, issues) {
  if (Array.isArray(node)) {
    for (const item of node) inspectJsonLdNode(item, issues);
    return;
  }
  if (!node || typeof node !== "object") return;

  const type = node["@type"];
  const types = Array.isArray(type) ? type : type ? [type] : [];

  if (types.includes("SoftwareApplication") && !node.aggregateRating && !node.review) {
    issues.push("SoftwareApplication JSON-LD missing aggregateRating/review (rich-result error)");
  }
  if (types.includes("SearchAction")) {
    const target = JSON.stringify(node.target ?? "");
    if (target.includes("search_term_string")) {
      issues.push("Deprecated SearchAction template leak ({search_term_string})");
    }
  }

  for (const value of Object.values(node)) {
    if (value && typeof value === "object") inspectJsonLdNode(value, issues);
  }
}

function loadDynamicServerRoutes() {
  const routes = new Set();
  if (!existsSync(APP_PATHS_MANIFEST)) return routes;
  const manifest = JSON.parse(readFileSync(APP_PATHS_MANIFEST, "utf8"));
  for (const key of Object.keys(manifest)) {
    if (!key.endsWith("/page")) continue;
    const raw = key
      .slice(0, -"/page".length)
      .split("/")
      .filter((seg) => seg && !(seg.startsWith("(") && seg.endsWith(")")));
    if (raw.some((seg) => seg.includes("..."))) continue;
    if (raw[0] === "[locale]") {
      const tail = raw.slice(1);
      if (tail.some((seg) => seg.startsWith("["))) continue;
      for (const prefix of LOCALE_PREFIXES) {
        routes.add(`/${[prefix, ...tail].join("/")}`);
      }
    } else if (!raw.some((seg) => seg.startsWith("["))) {
      routes.add(raw.length ? `/${raw.join("/")}` : "/");
    }
  }
  return routes;
}

async function loadRedirectMatchers() {
  const nextConfigPath = path.join(ROOT, "next.config.js");
  if (!existsSync(nextConfigPath)) return [];
  const nextConfig = require(nextConfigPath);
  const redirects = typeof nextConfig.redirects === "function" ? await nextConfig.redirects() : [];
  const matchers = [];
  for (const rule of redirects) {
    if (rule.has?.length) continue;
    const src = rule.source;
    const regexStr = src
      .replace(/:[a-zA-Z0-9_]+\(([^)]+)\)/g, "($1)")
      .replace(/:[a-zA-Z0-9_]+\+/g, ".+")
      .replace(/:[a-zA-Z0-9_]+\*/g, ".*")
      .replace(/:[a-zA-Z0-9_]+/g, "[^/]+");
    matchers.push({ source: src, destination: rule.destination, regex: new RegExp(`^${regexStr}$`) });
  }
  return matchers;
}

async function main() {
  const strict = process.argv.includes("--strict");
  const jsonOut = process.argv.includes("--json");

  if (!existsSync(APP_BUILD_DIR)) {
    console.error("No .next/server/app directory found. Run `pnpm exec next build` first.");
    process.exit(1);
  }

  const htmlFiles = walkFiles(APP_BUILD_DIR, (_full, name) => {
    if (!name.endsWith(".html")) return false;
    return !IGNORED_HTML_FILES.has(name);
  });

  const publicFiles = new Set(
    walkFiles(PUBLIC_DIR, () => true).map(
      (f) => `/${path.relative(PUBLIC_DIR, f).replace(/\\/g, "/")}`,
    ),
  );
  const dynamicServerRoutes = loadDynamicServerRoutes();
  const redirectMatchers = await loadRedirectMatchers();

  const pagesByRoute = new Map();
  for (const file of htmlFiles) {
    const route = htmlFileToRoute(file);
    const html = readFileSync(file, "utf8");
    const { locale, baseRoute } = splitLocale(route);
    const excludedFromSitemap = EXCLUDED_BASE_ROUTES.has(baseRoute);
    pagesByRoute.set(route, {
      ...extractPageSignals(route, html),
      locale,
      baseRoute,
      excludedFromSitemap,
    });
  }

  const errors = [];
  const warnings = [];
  const addError = (route, check, detail) => errors.push({ route, check, detail });
  const addWarning = (route, check, detail) => warnings.push({ route, check, detail });

  const titlesSeen = new Map();
  const descriptionsSeen = new Map();
  // Group missing return tags by target page so one missing page doesn't emit 10 errors.
  const missingReturnByTarget = new Map();

  for (const page of pagesByRoute.values()) {
    const { route, locale, excludedFromSitemap } = page;

    if (page.hasNextError) addError(route, "next-error", "Emitted __next_error__ fallback HTML");

    const isNoindex = page.robotsMeta?.includes("noindex") ?? false;
    if (excludedFromSitemap) {
      if (!isNoindex) {
        addWarning(route, "excluded-missing-noindex", "Route is excluded from sitemap but lacks robots noindex");
      }
      continue;
    }

    if (isNoindex) {
      addError(route, "noindex-in-sitemap", `Indexable route has robots="${page.robotsMeta}"`);
    }

    const allowedLangs = LOCALE_HTML_LANG[locale];
    if (!allowedLangs.includes(page.htmlLang)) {
      addError(
        route,
        "html-lang",
        `Expected lang in [${allowedLangs.join(", ")}], got "${page.htmlLang}"`,
      );
    }

    const wantComparableCanonical = normalizeComparableUrl(route);
    const gotComparableCanonical = page.canonical ? normalizeComparableUrl(page.canonical) : null;
    if (!page.canonical) {
      addError(route, "missing-canonical", 'Missing <link rel="canonical">');
    } else if (gotComparableCanonical !== wantComparableCanonical) {
      addError(route, "non-self-canonical", `Expected ${wantComparableCanonical}, got ${page.canonical}`);
    }

    if (!page.title) {
      addError(route, "missing-title", "Missing <title>");
    } else {
      const list = titlesSeen.get(page.title) ?? [];
      list.push(route);
      titlesSeen.set(page.title, list);

      if (/(\|\s*[^|]{4,})\s*\1\s*$/i.test(page.title)) {
        addError(route, "doubled-title-brand", `Title repeats its suffix: "${page.title}"`);
      }

      const maxTitle = locale === "ja" ? 42 : 68;
      if (page.title.length < 15) {
        addWarning(route, "short-title", `Title is very short (${page.title.length} chars): "${page.title}"`);
      } else if (page.title.length > maxTitle) {
        addWarning(route, "long-title", `Title may truncate (${page.title.length} > ${maxTitle} chars): "${page.title}"`);
      }
    }

    if (!page.description) {
      addError(route, "missing-description", 'Missing <meta name="description">');
    } else {
      const list = descriptionsSeen.get(page.description) ?? [];
      list.push(route);
      descriptionsSeen.set(page.description, list);

      const maxDesc = locale === "ja" ? 110 : 170;
      if (page.description.length < 50) {
        addWarning(route, "short-description", `Description is short (${page.description.length} chars)`);
      } else if (page.description.length > maxDesc) {
        addWarning(route, "long-description", `Description may truncate (${page.description.length} > ${maxDesc} chars)`);
      }
    }

    if (page.h1s.length === 0) {
      addError(route, "missing-h1", "No <h1> found in rendered HTML");
    } else if (page.h1s.length > 1) {
      addWarning(route, "multiple-h1", `Found ${page.h1s.length} <h1> elements`);
    }

    for (const err of page.jsonLdErrors) addError(route, "json-ld-parse", err);
    const jsonLdIssues = [];
    for (const block of page.jsonLdBlocks) inspectJsonLdNode(block, jsonLdIssues);
    for (const issue of jsonLdIssues) addError(route, "json-ld-schema", issue);

    // Hreflang target validity + reciprocity:
    if (page.alternates.length > 0) {
      const xDefault = page.alternates.find((a) => a.hreflang.toLowerCase() === "x-default");
      const wantEn = normalizeComparableUrl(page.baseRoute);
      if (!xDefault) {
        addError(route, "hreflang-missing-x-default", "Has hreflang alternates but no x-default");
      } else if (normalizeComparableUrl(xDefault.href) !== wantEn) {
        addError(route, "hreflang-bad-x-default", `Expected x-default=${wantEn}, got ${xDefault.href}`);
      }

      for (const alt of page.alternates) {
        const targetPath = normalizeUrlToPath(alt.href);
        if (!targetPath) {
          addError(route, "hreflang-external", `Non-site hreflang target: ${alt.href}`);
          continue;
        }
        const targetPage = pagesByRoute.get(targetPath);
        if (!targetPage) {
          addError(route, "hreflang-broken-target", `${alt.hreflang} -> ${alt.href} (no built page)`);
          continue;
        }
        if (targetPage.excludedFromSitemap || targetPage.robotsMeta?.includes("noindex")) {
          addError(route, "hreflang-to-noindex", `${alt.hreflang} -> ${alt.href} is noindex/excluded`);
          continue;
        }
        if (normalizeComparableUrl(targetPage.canonical) !== normalizeComparableUrl(alt.href)) {
          addError(
            route,
            "hreflang-non-canonical",
            `${alt.hreflang} -> ${alt.href} differs from target canonical ${targetPage.canonical}`,
          );
        }
        const reciprocal = targetPage.alternates.some(
          (back) => normalizeComparableUrl(back.href) === wantComparableCanonical,
        );
        if (!reciprocal) {
          const sources = missingReturnByTarget.get(targetPath) ?? new Set();
          sources.add(route);
          missingReturnByTarget.set(targetPath, sources);
        }
      }
    }

    // Internal link hygiene:
    for (const link of page.links) {
      const { href, rel } = link;
      if (
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("javascript:")
      ) {
        continue;
      }

      let parsed;
      try {
        parsed = new URL(href, SITE_URL);
      } catch {
        continue;
      }
      if (parsed.origin !== SITE_URL) continue;

      if (parsed.searchParams.has("duration") && !rel.split(/\s+/).includes("nofollow")) {
        addError(route, "duration-link-missing-nofollow", `Link "${href}" is missing rel="nofollow"`);
      }

      const targetPath = parsed.pathname === "/" ? "/" : parsed.pathname.replace(/\/+$/, "");
      if (
        pagesByRoute.has(targetPath) ||
        dynamicServerRoutes.has(targetPath) ||
        publicFiles.has(targetPath) ||
        RUNTIME_ROUTE_PATHS.has(targetPath) ||
        DYNAMIC_ALLOWED_PREFIXES.some((prefix) => targetPath.startsWith(prefix))
      ) {
        continue;
      }

      const redirectHit = redirectMatchers.find((m) => m.regex.test(targetPath));
      if (redirectHit) {
        addWarning(
          route,
          "internal-redirect-link",
          `Link "${href}" hits redirect (${redirectHit.source} -> ${redirectHit.destination})`,
        );
      } else {
        addError(route, "broken-internal-link", `Link "${href}" has no matching built route or static file`);
      }
    }
  }

  for (const [targetPath, sources] of missingReturnByTarget.entries()) {
    const sample = [...sources].sort().slice(0, 3).join(", ");
    addError(
      targetPath,
      "hreflang-missing-return",
      `Referenced via hreflang by ${sources.size} localized page(s) (${sample}${sources.size > 3 ? ", ..." : ""}) but emits no reciprocal HTML <link rel="alternate">`,
    );
  }

  for (const [title, routes] of titlesSeen.entries()) {
    if (routes.length > 1) {
      addError(routes.join(", "), "duplicate-title", `Duplicate <title> (${routes.length} pages): "${title}"`);
    }
  }
  for (const [desc, routes] of descriptionsSeen.entries()) {
    if (routes.length > 1) {
      addError(
        routes.join(", "),
        "duplicate-description",
        `Duplicate <meta description> (${routes.length} pages): "${desc.slice(0, 80)}..."`,
      );
    }
  }

  const indexableCount = [...pagesByRoute.values()].filter((p) => !p.excludedFromSitemap).length;
  const summary = {
    totalBuiltHtml: pagesByRoute.size,
    indexablePages: indexableCount,
    excludedPages: pagesByRoute.size - indexableCount,
    errorCount: errors.length,
    warningCount: warnings.length,
    errors,
    warnings,
  };

  if (jsonOut) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(
      `SEO Audit: ${summary.indexablePages} indexable pages (${summary.excludedPages} excluded) — ` +
        `${summary.errorCount} error(s), ${summary.warningCount} warning(s)`,
    );

    if (errors.length > 0) {
      console.log("\nErrors:");
      const byCheck = new Map();
      for (const e of errors) {
        const list = byCheck.get(e.check) ?? [];
        list.push(e);
        byCheck.set(e.check, list);
      }
      for (const [check, list] of byCheck.entries()) {
        console.log(`\n  [${check}] (${list.length})`);
        for (const item of list.slice(0, 20)) {
          console.log(`    - ${item.route}: ${item.detail}`);
        }
        if (list.length > 20) console.log(`    ... and ${list.length - 20} more`);
      }
    }

    if (warnings.length > 0) {
      console.log("\nWarnings:");
      const byCheck = new Map();
      for (const w of warnings) {
        const list = byCheck.get(w.check) ?? [];
        list.push(w);
        byCheck.set(w.check, list);
      }
      for (const [check, list] of byCheck.entries()) {
        console.log(`\n  [${check}] (${list.length})`);
        for (const item of list.slice(0, 10)) {
          console.log(`    - ${item.route}: ${item.detail}`);
        }
        if (list.length > 10) console.log(`    ... and ${list.length - 10} more`);
      }
    }
  }

  if (errors.length > 0 || (strict && warnings.length > 0)) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err?.stack || String(err));
  process.exit(1);
});

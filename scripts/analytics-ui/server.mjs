#!/usr/bin/env node
/**
 * Local-only unified analytics dashboard server for deepbreathingexercises.com.
 *
 * Binds strictly to 127.0.0.1 and reads local credentials (~/.config/dbe-*)
 * without exposing secrets to the browser or requiring Vercel production env vars.
 *
 * Usage:
 *   pnpm analytics:ui
 *   node scripts/analytics-ui/server.mjs --port 3333 --open
 */
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectAnalytics, collectApple, collectPageDetail } from "./collect.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HTML_PATH = path.join(__dirname, "index.html");
const HOST = "127.0.0.1";
const OVERVIEW_TTL_MS = 5 * 60 * 1000;
const APPLE_TTL_MS = 15 * 60 * 1000;
const PAGE_TTL_MS = 5 * 60 * 1000;

function parseArgs(argv) {
  const opts = { port: Number(process.env.ANALYTICS_UI_PORT || 3333), open: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--port") {
      const n = Number(argv[++i]);
      if (!Number.isInteger(n) || n < 1 || n > 65535) {
        throw new Error(`Invalid --port: ${argv[i]}`);
      }
      opts.port = n;
    } else if (arg === "--open") {
      opts.open = true;
    } else if (arg === "--help" || arg === "-h") {
      console.log("Usage: node scripts/analytics-ui/server.mjs [--port 3333] [--open]");
      process.exit(0);
    }
  }
  return opts;
}

function parseDays(raw, fallback = 28) {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 180) return fallback;
  return n;
}

const cache = new Map();
const inflight = new Map();

async function cached(key, ttlMs, forceRefresh, loader) {
  const now = Date.now();
  if (!forceRefresh) {
    const hit = cache.get(key);
    if (hit && hit.expiresAt > now) return hit.value;
  }
  if (inflight.has(key)) return inflight.get(key);
  const promise = Promise.resolve()
    .then(loader)
    .then((value) => {
      cache.set(key, { value, expiresAt: Date.now() + ttlMs });
      inflight.delete(key);
      return value;
    })
    .catch((err) => {
      inflight.delete(key);
      throw err;
    });
  inflight.set(key, promise);
  return promise;
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

const opts = parseArgs(process.argv.slice(2));

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${HOST}:${opts.port}`);
    if (req.method !== "GET") {
      sendJson(res, 405, { error: "Method not allowed" });
      return;
    }

    if (url.pathname === "/" || url.pathname === "/index.html") {
      const html = readFileSync(HTML_PATH, "utf8");
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(html);
      return;
    }

    if (url.pathname === "/api/health") {
      sendJson(res, 200, { ok: true, now: new Date().toISOString() });
      return;
    }

    if (url.pathname === "/api/overview") {
      const days = parseDays(url.searchParams.get("days"), 28);
      const queryDays = parseDays(url.searchParams.get("queryDays"), 90);
      const refresh = url.searchParams.get("refresh") === "1";
      const data = await cached(
        `overview:${days}:${queryDays}`,
        OVERVIEW_TTL_MS,
        refresh,
        () => collectAnalytics({ days, queryDays }),
      );
      sendJson(res, 200, data);
      return;
    }

    if (url.pathname === "/api/apple") {
      const days = parseDays(url.searchParams.get("days"), 28);
      const refresh = url.searchParams.get("refresh") === "1";
      const data = await cached(
        `apple:${days}`,
        APPLE_TTL_MS,
        refresh,
        () => collectApple({ days }),
      );
      sendJson(res, 200, data);
      return;
    }

    if (url.pathname === "/api/page") {
      const pagePath = url.searchParams.get("path") || "/";
      const days = parseDays(url.searchParams.get("days"), 28);
      const queryDays = parseDays(url.searchParams.get("queryDays"), 90);
      const refresh = url.searchParams.get("refresh") === "1";
      const data = await cached(
        `page:${pagePath}:${days}:${queryDays}`,
        PAGE_TTL_MS,
        refresh,
        () => collectPageDetail({ pagePath, days, queryDays }),
      );
      sendJson(res, 200, data);
      return;
    }

    sendJson(res, 404, { error: "Not found" });
  } catch (err) {
    sendJson(res, 500, { error: err?.message || "Unexpected error" });
  }
});

server.listen(opts.port, HOST, () => {
  const url = `http://${HOST}:${opts.port}`;
  console.log(`Deep Breathing Analytics UI running at ${url}`);
  console.log("Local-only (127.0.0.1). Press Ctrl+C to stop.");
  if (opts.open && process.platform === "darwin") {
    execFile("open", [url], () => {});
  }
});

function shutdown() {
  server.close(() => process.exit(0));
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

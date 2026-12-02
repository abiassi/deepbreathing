#!/usr/bin/env node
console.error(
  "scripts/appstore/with-eas-credentials.mjs is retired (the old Reentry Systems key no longer has access, and the Individual team's EAS Submit key lacks Analytics Reports scope).\n" +
    "Run `node scripts/appstore/funnel-report.mjs` instead — it auto-loads `~/.config/dbe-asc-analytics.json` (or `ASC_CONFIG_FILE` / `ASC_*` env vars). See `docs/appstore/funnel-reporting.md`."
);
process.exitCode = 1;

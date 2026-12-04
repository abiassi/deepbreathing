---
name: dbe-accounts-auth
description: Query Neon Postgres new-account signups and run a non-destructive auth probe on deepbreathingexercises.com.
---

# DBE Accounts & Auth

Ground truth for accounts is Neon `"user"` — not GA4 "New users" (visitors) or `conversion_signup_completed` (proxy). Host/schema: `docs/runbooks/tools-and-data-sources.md`.

## Query New Accounts (read-only)

No `psql` locally — run from repo root so bundled `pg` resolves. Pull creds fresh and delete `/tmp/.db-env` in one chain:

```bash
vercel env pull /tmp/.db-env --environment=production --yes 2>/dev/null && \
  eval "$(grep -E '^(POSTGRES|DATABASE)' /tmp/.db-env | sed 's/^/export /')" && \
  rm -f /tmp/.db-env && \
  DB_URL="${POSTGRES_URL_NON_POOLING:-$DATABASE_URL}" \
  node .claude/skills/dbe-accounts-auth/scripts/accounts.mjs
```

- Never run `UPDATE`/`DELETE`/DDL without explicit confirmation.
- **Schema gotchas:** Quote `"user"`, `"account"`, `"session"`, `"verification"`. Method = `account."providerId"` (`google`; no row = magic-link). Auth checks `email_suppressions` before Resend sends.

## Non-Destructive Auth Probe

1. `GET https://deepbreathingexercises.com/api/auth/get-session` → **200** (`{}`/`null`).
2. `GET https://origin.deepbreathingexercises.com/api/auth/get-session` → **200** (OAuth callback uses `origin.`).
3. `/` → **Sign up** → modal renders (Google + magic link).
4. **Continue with Google** → redirects to `accounts.google.com` with PKCE (`code_challenge`, `state`, `redirect_uri=...origin.../api/auth/callback/google`). **STOP at Google's screen.**

## Hard Limits

- **Never** complete Google login or create an account.
- **Never** send a magic-link test email without explicit permission (real Resend email).
- At ~0.4 signups/day, multi-day zeros happen; run the probe before calling an outage.

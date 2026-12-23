# Deep Breathing Exercises

Web app (Next.js App Router in `src/`, production `https://deepbreathingexercises.com`, origin `https://origin.deepbreathingexercises.com`) + Expo iOS app (`apps/mobile`). Command Center project: `deep-breathing` (`dkmt-cc context deep-breathing`).

- **Public repo — no personal names:** Never write customer, user, or support names, emails, or identifying details in commits, PRs, docs, screenshots, or tests. Write "a customer".
- **Production provenance:** Production web deploys from GitHub `main` only. Never run `vercel --prod`, `vercel promote`, or `gh pr merge --auto` (`main` has no branch protection; wait for green CI then run `gh pr merge`). Hold net-new above-the-fold UI/chrome changes for Abi's visual sign-off; ask before DB migrations, auth, data deletion, payments, secrets, or user messaging.
- **Local DB:** Never run `vercel env pull --environment=development` (points to production Neon). Run `scripts/dev/setup-local-db.sh` once per checkout, then `pnpm dev`.
- **Checks over prose:** Encode mechanical invariants as ESLint rules or `scripts/tests/*.test.mjs`, not comments or docs.
- **Experiments & ops:** Read `docs/SEO-EXPERIMENTS.md` before any SEO change; log SEO/UX experiments in `docs/SEO-EXPERIMENTS.md` / `docs/PRODUCT-EXPERIMENTS.md` before shipping. Tool IDs & gotchas: `docs/runbooks/tools-and-data-sources.md`. On-demand ops skills live in `.claude/skills/`.
- **Verify:** `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm run check:native-i18n`, `pnpm --filter mobile test`, `pnpm exec next build`, `pnpm seo:audit`.

| Change | Owner and verification |
| --- | --- |
| Audio | Codex Astra 6.3 medium makes or signs off every audio change. Use [verify-deepbreathing-audio](.agents/skills/verify-deepbreathing-audio/SKILL.md). |

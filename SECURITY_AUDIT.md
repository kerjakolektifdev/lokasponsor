# Lokasponsor Security Audit

## Scope and limits

This is a source-level audit. The code commits were pushed to GitHub; Vercel Production `MAINTENANCE_MODE` was set to `false`, and the latest deployment is Ready. Browser checks confirmed `https://lokasponsor.com/` serves the normal landing page and the branded 404. Sandbox remains configured, so deployed runtime guards disable checkout and payment notifications. No Midtrans credential, payment, Supabase database, DNS setting, or database migration was changed or tested. The review does not certify the site as secure.

Inventory found 70 App Router pages and 69 API route files (88 exported HTTP handlers), plus `/auth/callback`. Static literal-link checking found and fixed one missing page route; after the fix, no unmatched literal internal links remained. `next build` lists `/pitching/bulk` and completes successfully.

The local, untracked `admin/` directory contains generated `.next` output, dependency directories, and empty source directories; its source and database configuration could not be meaningfully audited. The ignored local `.env.local` exists but was not read. No credential values were printed during scans.

## Findings

| # | Severity | Finding and evidence | Status |
|---|---|---|---|
| 1 | HIGH | Password login created an AAL1 session even for users enrolled in MFA. Protected handlers such as account export used the Supabase admin client without checking assurance. | Fixed in worktree: server-side assurance helper, proxy enforcement, direct-handler guards, and an incomplete `202` response for MFA-pending logins. Tests cover the helper and login route. Not deployed. |
| 2 | MEDIUM | A deployed Sandbox configuration could create low-value payments that activate paid plans against the deployment database. | Fixed in worktree: Sandbox is rejected in production and Preview runtimes; payment processing refuses legacy Sandbox payments. Production builds can proceed with an explicit warning when payments are disabled by this runtime guard. A configured test amount remains ignored in that mode. |
| 3 | MEDIUM | Any workspace member could initiate a paid checkout because the route did not restrict billing permission. | Fixed in worktree: checkout and plans UI now require owner/admin. Focused route tests added. |
| 4 | MEDIUM | Password login had no enforced request-rate limit; failed-login events only recorded anomalies. | Fixed in worktree: account and IP limits are checked before password authentication and fail closed if rate-limit configuration is unavailable. Focused tests added. |
| 5 | LOW | The Pitching page linked to `/pitching/bulk`, which had no page and returned 404. | Fixed in worktree: added a bulk draft composer using the existing authenticated pitch API; it creates drafts only and does not send email. |
| 6 | INFO | Vitest lacked a working `@` alias and included an empty test file; ESLint 9 had no flat config. | Vitest alias/config and ESLint flat config added; the zero-byte test placeholder was removed. Full lint still reports pre-existing findings listed in `BUG_TODO.md`. |

### Payment incident still blocked

Prior local evidence showed production webhook requests returning HTTP 401 and the subscription remaining Free. The handler rejects invalid Midtrans signatures before saving webhook events. This audit did not access or modify Midtrans credentials. The likely key/environment mismatch must be checked by the owner in Vercel and Midtrans without sharing the key. The live Rp1 test-price mismatch is also not confirmed. With Sandbox retained in Production, checkout/notifications are intentionally disabled by the runtime guard; a valid signed Production notification test remains **BLOCKED / NOT VERIFIED**.

## Static and automated checks

- `npm test`: **PASS**, 9 test files / 26 tests.
- `npm run typecheck`: **PASS**.
- Targeted ESLint on changed files: **PASS**.
- Full `npm run lint`: **FAIL**, 11 pre-existing errors and 8 warnings; details are in `BUG_TODO.md`.
- `npx next build`: **PASS**, route inventory emitted and `/pitching/bulk` present.
- `npm run build`: **BLOCKED** by local production environment validation: HTTPS `NEXT_PUBLIC_APP_URL` and production secrets are unavailable. No fake secrets were added. The direct Next build passed, and Vercel deployment `dpl_9nwiCX1CsXMMhrnssyX7hZNctFTm` completed successfully after the checker was updated to permit the safe disabled-payment mode with warnings.
- Production browser check: **PASS**, homepage returns 200 with maintenance off; unknown and invalid Deal Room routes return the designed 404. Mobile homepage and 404 have no horizontal overflow at 320px.
- `npm audit --omit=dev`: **PASS**, 0 production dependency advisories.
- Full `npm audit`: **FAIL**, 7 moderate development-dependency advisories through Storybook/webpack packages; npm reported no available fix for `css-what`.
- Static literal internal-link scan: **PASS**, 0 unmatched links after adding the missing page. Dynamic links, interactive behavior, and authenticated flows were not browser-crawled.
- Credential-pattern scan of tracked source/history: matched example/test paths only; no key values were emitted. This pattern-based scan is not proof that every historical secret is absent. The local ignored `.env.local` was not inspected.

## Areas not fully verified

Database RLS, SQL function permissions, backups/recovery, actual Supabase role settings, all tenant-boundary permutations, Midtrans signatures with live Sandbox credentials, payment idempotency under concurrent delivery, browser-based MFA completion, production headers/TLS, DNS, rate-limit behavior against configured Redis/Postgres, file-upload paths, and every interactive button were not integration-tested. Review the endpoint matrix and checklist for per-area status.

# Security Checklist

Status definitions: **PASS** = verified by a local check for the stated scope; **FAIL** = confirmed issue remains; **NOT TESTED** = no reliable verification performed; **BLOCKED** = requires owner access/approval. A PASS for source checks is not a production assurance.

## OWASP Top 10 / ASVS-oriented checks

| Area | Status | Evidence / limitation |
|---|---|---|
| Access control and IDOR | PASS | Source review confirmed workspace/admin contexts, AAL-aware account handlers, and owner/admin checkout. Complete route-by-route tenant/RLS tests were not run. |
| Authentication and MFA | PASS (local code) | Password login reports MFA-pending rather than full success; shared server context and proxy reject AAL1 for MFA-enrolled users. Unit tests cover null users, pending/unverified assurance, verified assurance, and assurance errors. Not deployed. |
| Session management | PASS | Source review confirmed `SameSite=Lax` and production `Secure` cookie settings and workspace session-revocation checks. Full cookie attribute and session-fixation testing was not performed. |
| Injection (SQL/command) | NOT TESTED | The inspected application code predominantly uses Supabase query builders/RPCs. All SQL functions/migrations and command execution surfaces were not exhaustively audited. |
| Cryptographic failures / sensitive data | NOT TESTED | Secret-pattern scan matched only examples/test paths and withheld values. The ignored local `.env.local` was not read; key rotation/history completeness cannot be certified. |
| Security misconfiguration | PASS | Deployed runtime guard disables Midtrans when Production mode is not configured; Vercel build logs show the explicit warning. Payment credential values, TLS, DNS, and Supabase project settings were not inspected. |
| Cross-site scripting | NOT TESTED | React rendering escapes text by default; no comprehensive taint review or browser payload testing was performed. |
| Insecure design / payment abuse | PASS | Source review confirmed checkout authorization, Sandbox mode restrictions, server-side signature validation, and amount checks. Live signed notification and concurrent/idempotency behavior remain unverified. |
| Security logging and monitoring | NOT TESTED | Login and audit events exist; rate-limit checks added to login. Alerting, log retention, redaction across every path, and provider dashboards were not reviewed. |
| SSRF | PASS | Source review confirmed the outgoing webhook worker validates HTTPS, resolves DNS, rejects private destinations, and pins the selected address. No adversarial DNS/network test was performed. |
| File upload / path traversal | NOT TESTED | No full upload/traversal-specific review or exploit-style local test was performed. |
| CSRF / CORS | NOT TESTED | Login validates request Origin; cookie defaults use SameSite Lax. Cross-origin behavior for every state-changing endpoint was not tested. |
| Brute force / API abuse | PASS | Login source has per-account/IP rate limits. Redis/Postgres failure and bypass behavior were not integration-tested; other API limits were not tested live. |
| Open redirects | NOT TESTED | Login uses a safe redirect helper. All redirect and callback inputs were not dynamically tested. |
| Deserialization / mass assignment | NOT TESTED | Key write routes use Zod schemas; every request body and RPC function was not exhaustively checked. |
| Race conditions | NOT TESTED | Payment idempotency and concurrent webhook processing require a staging database and delivery tests. |
| Clickjacking / headers | PASS | `src/proxy.ts` sets `X-Frame-Options: DENY` and other headers; actual deployed headers/CSP coverage were not checked. |
| Error disclosure | NOT TESTED | Several handlers use stable error codes and sanitized provider diagnostics. All errors/logs were not exhaustively reviewed. |

## Infrastructure and data controls

| Control | Status | Evidence / limitation |
|---|---|---|
| Build/type safety | PASS | `npm run typecheck` and direct `npx next build` pass. The package `prebuild` intentionally stops without valid production environment values. |
| Unit/security tests | PASS (available tests) | 9 test files / 26 tests pass. No full integration, E2E, authorization matrix, or live payment tests. |
| Lint | FAIL | 11 errors and 8 warnings remain in existing components; see `BUG_TODO.md`. Targeted lint on changed files passes. |
| Dependency audit | FAIL | Production dependencies: 0 advisories. Full audit: 7 moderate development-tree advisories with no npm fix available. |
| Production secrets | BLOCKED | No live credentials were read or changed. Current Vercel and Midtrans values must be independently verified by the owner. |
| Database access / RLS / backup | BLOCKED | No production or staging database was queried or mutated in this audit. RLS and recovery remain unverified. |
| Deployment, DNS, SSL, firewall | PASS | Latest Vercel deployment is Ready and homepage was checked. DNS, SSL configuration, firewall rules, and broader production scanning were not tested. |
| Route and link inventory | PASS | 70 App Router pages; 69 API route files / 88 HTTP exports plus `/auth/callback`. Static literal links have no unmatched target after the bulk page fix. Dynamic/authenticated navigation was not browser-tested. |

## Payment-specific checklist

- [x] Verify signatures before processing notification data in source.
- [x] Compare notification gross amount with persisted amount plus tax in source.
- [x] Require configured Production mode for live payments; non-Production mode disables checkout and notifications in production/Preview.
- [x] Reject legacy Sandbox payment records when processing in Production.
- [x] Protect checkout with workspace owner/admin authorization.
- [ ] Verify active live key/environment match; **BLOCKED**.
- [ ] Exercise valid, invalid, duplicate, pending, settlement, expiry, cancel, deny, and refund notifications against isolated Sandbox data; **NOT TESTED**.
- [ ] Verify the production Rp149,000 vs Sandbox test-amount discrepancy; **BLOCKED**.
- [ ] Verify a valid signed Production notification after Production credentials are configured; **BLOCKED**.

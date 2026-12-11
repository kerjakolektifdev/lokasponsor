# Security and Bug-Fix Changelog

Security/UI changes were committed as `8b9c12f` and `5f990cb`, then pushed to `origin/main`. Vercel Production `MAINTENANCE_MODE` was set to `false`; deployment `dpl_9nwiCX1CsXMMhrnssyX7hZNctFTm` is Ready and serves `lokasponsor.com`. Midtrans remains Sandbox, so deployed guards disable checkout and notifications. No payment credential, production database, or migration was changed.

## Authentication and authorization

- Added `src/lib/supabase/auth-context.ts` to fail closed unless the user is authenticated and any enrolled MFA factor is verified at AAL2.
- Updated `src/proxy.ts` to prevent MFA-pending sessions from accessing protected pages and API routes, with explicit login/callback exceptions and refresh-cookie preservation.
- Updated `src/lib/supabase/workspace.ts`, `src/features/admin/services/admin-context.ts`, account export/deletion, control events, invitation acceptance, and support conversation/message routes to use the AAL-aware context.
- Updated `src/app/api/auth/login/route.ts` to report MFA-pending login as HTTP 202, fail closed when assurance cannot be verified, and apply per-account/IP rate limits.
- Updated the login page to explain required MFA and assurance verification errors.
- Restricted billing checkout to workspace owners/admins and reflected that authorization in the plans page.

## Midtrans and billing

- Added `src/features/billing/services/midtrans-environment.ts`; Sandbox is only accepted in local development, while production and Preview require Production mode.
- Enforced the environment in checkout, webhook ingress, event processing, and plans UI. Production builds now emit an explicit warning rather than failing when Sandbox is retained, while runtime guards keep checkout and notifications disabled.
- Prevented production processing from activating legacy payment records created in Sandbox.
- Updated `.env.example` and `docs/MIDTRANS_SETUP.md`; Sandbox test pricing is documented for local testing only.
- Added environment, login, and billing authorization tests.

## Routing and verification

- Added `src/app/(dashboard)/pitching/bulk/page.tsx` and `src/components/pitching/BulkPitchComposer.tsx` so the existing bulk-pitch link creates separate drafts through the existing API without sending email.
- Updated `src/app/room/[token]/page.tsx` to validate the public token on the server and use the shared designed 404 for invalid or expired links.
- Added `eslint.config.mjs`; ignored generated `admin/.next` output.
- Added the Vitest alias configuration in `vitest.config.mts`, removed the empty duplicate configuration and zero-byte test placeholder, and updated the support-route test mock for MFA assurance.
- Added the requested reports: `SECURITY_AUDIT.md`, `BUG_TODO.md`, `SECURITY_CHECKLIST.md`, `API_ENDPOINTS.md`, and `CHANGELOG_SECURITY.md`.

## Validation

- `npm test`: 9 files / 26 tests passed.
- `npm run typecheck`: passed.
- Targeted ESLint for changed files: passed.
- `npx next build`: passed; route list includes `/pitching/bulk`.
- Static literal-link check: 0 unmatched links.
- Browser QA: 11 representative public/auth/error routes returned expected status at tested paths and had no horizontal overflow at 320, 390, 768, or 1440px; invalid routes rendered the designed 404.
- `npm audit --omit=dev`: 0 vulnerabilities; full `npm audit`: 7 moderate development dependency advisories, no npm fix available.
- Full `npm run lint`: 11 existing errors / 8 warnings remain; see `BUG_TODO.md`.
- `npm run build`: production environment precheck blocked because required local production values are unavailable. No placeholder secrets were added.
- Vercel Production deployment succeeded with explicit warnings that Sandbox checkout/notifications are disabled.

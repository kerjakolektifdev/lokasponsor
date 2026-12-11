# Bug and Follow-up Register

This register records confirmed fixes and remaining work from the audit. “Fixed” means changed, validated, and included in a successful Vercel deployment where noted.

## Fixed

| Priority | Issue | Location | Resolution / validation |
|---|---|---|---|
| HIGH | MFA-enrolled users could use an AAL1 session against protected endpoints. | `src/app/api/auth/login/route.ts`, `src/proxy.ts`, `src/lib/supabase/auth-context.ts`, authenticated API handlers | Added AAL2 checks for enrolled users, fail-closed behavior, explicit MFA-pending login response, and regression tests. `npm test` and typecheck pass. |
| MEDIUM | Production/Preview could process Sandbox payments against its configured database. | `src/features/billing/services/midtrans-environment.ts`, checkout/webhook/adapter, `scripts/check-env.ts` | Runtime guards reject Sandbox payments and notifications in deployments. The site can build with Sandbox configuration but reports that paid checkout is disabled. |
| MEDIUM | Non-owner/admin workspace members could initiate paid checkout. | `src/app/api/billing/checkout/route.ts`, plans page | Added owner/admin authorization in the API and UI; viewer/member route tests pass. |
| MEDIUM | Login brute force was logged but not rate-limited. | `src/app/api/auth/login/route.ts` | Added per-account and per-IP limits before sign-in; request returns 429 with `Retry-After`. Tests pass. |
| LOW | Pitching page linked to a nonexistent bulk page. | `src/app/(dashboard)/pitching/page.tsx` and new bulk page/component | Implemented bulk draft creation; static route-link scan has no missing targets and build lists the route. |
| LOW | Invalid Deal Room tokens returned a `200` page shell with a generic client error instead of the designed 404. | `src/app/room/[token]/page.tsx` | Validate the token on the server and call `notFound()` for invalid/expired rooms; browser check confirms HTTP 404 and the shared branded 404 page at 320px. |
| INFO | Test runner alias/configuration was empty or missing; empty test placeholder failed the suite. | `vitest.config.mts`, `tests/unit/` | Added alias config and removed the zero-byte placeholder. Full test suite passes. |
| INFO | ESLint 9 had no flat configuration. | `eslint.config.mjs` | Added Next.js flat config and excluded generated `admin/.next` output. Lint now runs and exposes the outstanding findings below. |

## Open or blocked

| Priority | Issue / work | Location | Status / next action |
|---|---|---|---|
| MEDIUM | Paid checkout is unavailable while Production remains in Sandbox mode. | Vercel Production Midtrans configuration | **BLOCKED by configuration**: deployed runtime guards reject Sandbox checkout/notifications. Configure Production credentials directly in Vercel before enabling payments; do not send keys in chat. |
| HIGH | Live Midtrans notifications previously returned 401; subscription remained Free. | `/api/webhooks/midtrans` and provider credentials | **BLOCKED** pending owner verification that the active Midtrans environment/key matches the server configuration. Do not share the secret. Test only with Sandbox. |
| MEDIUM | Local production build precheck lacks local production-shaped values. | `.env.local` | **BLOCKED locally only**: required HTTPS URL/secrets are unavailable here. The Vercel Production build succeeded; do not create placeholder secrets. |
| MEDIUM | Full dependency audit reports 7 moderate advisories in development dependencies via Storybook/webpack, including `css-what`; npm reports no fix. | `package-lock.json`, Storybook dependency tree | **OPEN**: monitor upstream and reassess when compatible patched releases are available. Production-only audit reports 0 vulnerabilities. |
| LOW | Full lint reports React purity / effect-state findings. | `src/app/(admin)/admin/page.tsx`; `src/app/(dashboard)/deal-rooms/page.tsx`; `src/app/(dashboard)/settings/api-keys/page.tsx`; `src/app/(dashboard)/settings/data-privacy/page.tsx`; `src/app/(dashboard)/settings/webhooks/page.tsx`; `src/app/(dashboard)/tasks/page.tsx`; `src/app/(dashboard)/trash/page.tsx`; `src/components/deal-rooms/RoomClient.tsx`; `src/components/marketing/LandingPage.tsx`; `src/components/team/TeamInvitations.tsx` | **OPEN**: full lint has 11 errors (mostly `react-hooks/set-state-in-effect`; two `Date.now` render-purity findings). These predate this change set and need component-specific refactors. |
| INFO | Full lint reports internal `window.location.assign()` navigation warnings. | `src/app/account-suspended/page.tsx`; `src/components/admin/AdminWorkspaceHeader.tsx`; `src/components/layout/WorkspaceHeader.tsx`; `src/components/realtime/ControlListener.tsx` | **OPEN**: consider replacing with Next router navigation where behavior permits. |
| INFO | Only literal internal links were statically matched; dynamic route values and button outcomes were not browser-tested. | Frontend routes and components | **NOT TESTED**: run authenticated Playwright flows against a staging database after credentials/configuration are approved. |
| INFO | Local `admin/` tree is untracked and has generated build/dependency artifacts but no auditable source files in its visible source directories. | `admin/` | **NOT TESTED**: provide/identify the intended source if this tree is part of the application. |

## Regression results

- `npm test`: 9 files / 26 tests passed.
- `npm run typecheck`: passed.
- Targeted ESLint for changed files: passed.
- `npx next build`: passed.
- Full `npm run lint`: 11 errors / 8 warnings remain.
- Full and production-only dependency audit results are recorded in `SECURITY_AUDIT.md`.
- Browser QA: 11 representative public/auth/error routes tested at 320, 390, 768, and 1440px with no horizontal overflow; missing-route and invalid Deal Room URLs render the designed 404. Authenticated workspace pages require a valid test account and were not browser-tested.
- Production: Vercel deployment is Ready, `/` returns 200 without maintenance, and an invalid Deal Room URL returns the designed 404. Midtrans checkout remains disabled until Production credentials are configured.

# API Endpoint Inventory

Static inventory of `src/app/**/route.ts` plus `/auth/callback`. The build enumerated 69 API route files and 88 exported HTTP methods. **STATIC PASS** means the source contains the named guard; it does not mean live authorization, database RLS, or every business rule was integration-tested. Unexported HTTP methods rely on Next.js returning 405.

| Route | Methods | Authentication / authorization | Validation and security status |
|---|---|---|---|
| `/api/account` | GET | Workspace session; organization-bound context | **STATIC PASS**; response scope and RLS not integration-tested. |
| `/api/account/deletion` | GET, POST | AAL-aware authenticated user; own request, owner-transfer check | **STATIC PASS**; POST validates optional reason and schedules review; database behavior not tested. |
| `/api/account/export` | GET | AAL-aware authenticated user; exports only the current user’s records | **STATIC PASS**; rate limited; admin-client/RLS behavior not live-tested. |
| `/api/account/profile` | PATCH | Workspace session; current user/workspace context | **STATIC PASS**; route-specific body checks not dynamically fuzzed. |
| `/api/admin/account` | GET | Admin context and permission | **STATIC PASS**; admin role/session database checks not integration-tested. |
| `/api/admin/announcements` | POST | Admin context and write permission | **STATIC PASS**; live authorization not tested. |
| `/api/admin/announcements/[id]/publish` | POST | Admin context and write permission | **STATIC PASS**; typed route parameter; live authorization not tested. |
| `/api/admin/announcements/[id]/revoke` | POST | Admin context and write permission | **STATIC PASS**; typed route parameter; live authorization not tested. |
| `/api/admin/development-logs` | POST | Admin context and write permission | **STATIC PASS**; body validation/runtime behavior not integration-tested. |
| `/api/admin/flags` | POST | Admin context and write permission | **STATIC PASS**; runtime authorization not tested. |
| `/api/admin/flags/[id]` | PATCH | Admin context and write permission | **STATIC PASS**; typed route parameter; runtime authorization not tested. |
| `/api/admin/jobs/[id]/retry` | POST | Admin context and job-retry permission | **STATIC PASS**; job state transitions not integration-tested. |
| `/api/admin/support` | GET | Admin context and support-read permission | **STATIC PASS**; runtime authorization not tested. |
| `/api/admin/support/messages` | GET, POST | Admin context and support permission | **STATIC PASS**; request body/runtime behavior not integration-tested. |
| `/api/admin/users` | GET | Admin context and user-read permission | **STATIC PASS**; runtime authorization not tested. |
| `/api/admin/users/[id]/force-logout` | POST | Admin context and user-management permission | **STATIC PASS**; session effects not tested. |
| `/api/admin/users/[id]/reactivate` | POST | Admin context and user-management permission | **STATIC PASS**; account effects not tested. |
| `/api/admin/users/[id]/suspend` | POST | Admin context and user-management permission | **STATIC PASS**; account effects not tested. |
| `/api/admin/webhooks/[id]/reprocess` | POST | Admin context and webhook-management permission | **STATIC PASS**; retry behavior not integration-tested. |
| `/api/announcements` | GET | Workspace session | **STATIC PASS**; visibility rules not integration-tested. |
| `/api/announcements/[id]/dismiss` | POST | Workspace session; user-scoped dismissal | **STATIC PASS**; runtime behavior not tested. |
| `/api/auth/login` | POST | Public password login; Origin check; MFA-pending session is not full access | **STATIC PASS**; Zod validation and account/IP rate limits; login/MFA tests pass. |
| `/api/billing` | GET | Workspace session; organization-scoped billing summary | **STATIC PASS**; database RLS not live-tested. |
| `/api/billing/checkout` | POST | Workspace owner/admin only; organization-bound payment | **STATIC PASS**; Zod plan allowlist, rate limit, deployed Production-mode guard, provider URL allowlist. Role tests pass; no provider call made. |
| `/api/brands` | GET, POST | Workspace session; organization/public-brand scope | **STATIC PASS**; body and tenant boundaries not integration-tested. |
| `/api/brands/import` | POST | Workspace session | **STATIC PASS**; external/network and malformed-input cases not tested. |
| `/api/brands/shortlist` | POST | Workspace session | **STATIC PASS**; runtime data scope not tested. |
| `/api/control/events` | GET | AAL-aware user; session revocation and membership checked | **STATIC PASS**; event visibility/RLS not integration-tested. |
| `/api/cron/worker` | GET, POST | Constant-time `CRON_SECRET` comparison | **STATIC PASS**; outbound webhook destinations use HTTPS/DNS/private-address checks. No live worker run. |
| `/api/deal-rooms` | GET, POST | Workspace session; organization-scoped rooms | **STATIC PASS**; token lifecycle and database behavior not tested. |
| `/api/deal-rooms/[id]/revoke` | POST | Workspace session; organization-scoped revoke | **STATIC PASS**; live authorization not tested. |
| `/api/features` | GET | Workspace session; organization feature flags | **STATIC PASS**; database behavior not tested. |
| `/api/health` | GET | Public | **INFO**; returns basic status and booleans indicating whether integrations are configured, not credential values. |
| `/api/invitations` | GET, POST | Workspace session; owner/admin role for management | **STATIC PASS**; invite input and email delivery not integration-tested. |
| `/api/invitations/accept` | POST | AAL-aware user; token hashed before RPC | **STATIC PASS**; Zod token constraints; RPC/database behavior not tested. |
| `/api/invitations/[id]` | DELETE | Workspace session; organization-bound invitation | **STATIC PASS**; live authorization not tested. |
| `/api/media-kits` | GET, POST | Workspace session; organization ownership | **STATIC PASS**; data/RLS behavior not tested. |
| `/api/notifications` | GET, PATCH | Workspace session; user-scoped notifications | **STATIC PASS**; patch authorization not integration-tested. |
| `/api/org/api-keys` | GET, POST | Workspace owner/admin; feature and Business-plan checks | **STATIC PASS**; secrets are hashed at rest and shown once; live DB not tested. |
| `/api/org/api-keys/[id]` | DELETE | Workspace owner/admin; ID and organization filter | **STATIC PASS**; revoke behavior not integration-tested. |
| `/api/org/webhooks` | GET, POST | Workspace owner/admin; feature/plan checks | **STATIC PASS**; outbound URL policy is enforced by worker; no delivery test. |
| `/api/org/webhooks/[id]` | DELETE | Workspace owner/admin; organization-bound resource | **STATIC PASS**; live authorization not tested. |
| `/api/organization` | GET, PATCH | Workspace session; organization context | **STATIC PASS**; role-specific mutations not fully tested. |
| `/api/pitches` | GET, POST | Workspace session; permitted workspace roles | **STATIC PASS**; Zod body schema and org-bound proposal/brand checks. |
| `/api/pitches/[id]/send` | POST | Workspace session; pitch organization/owner checks | **STATIC PASS**; validated recipient/content and idempotency key; email provider not contacted. |
| `/api/pitches/[id]/status` | PATCH | Workspace session; organization-bound pitch | **STATIC PASS**; state/version behavior not integration-tested. |
| `/api/proposals` | GET, POST | Workspace session; organization scope | **STATIC PASS**; body validation/business limits not live-tested. |
| `/api/proposals/[id]` | DELETE, GET, PATCH | Workspace session; proposal organization scope | **STATIC PASS**; each method’s mutation rules not integration-tested. |
| `/api/proposals/[id]/export` | GET | Workspace session; proposal organization scope | **STATIC PASS**; export output not integration-tested. |
| `/api/proposals/[id]/pdf` | GET | Workspace session; proposal organization scope | **STATIC PASS**; PDF rendering not browser-tested. |
| `/api/public/media-kits/[slug]` | GET | Public slug; published/public visibility and feature check | **STATIC PASS**; output is explicitly selected; no live data test. |
| `/api/public/rooms/[token]` | GET | Public unguessable Deal Room token | **STATIC PASS**; expiry/revocation via lookup; no live token test. |
| `/api/public/rooms/[token]/approve` | POST | Public Deal Room token; one-time approval RPC | **STATIC PASS**; rate limit, Zod consent/name/email, document hash. |
| `/api/public/rooms/[token]/certificate` | GET | Public token plus approved document hash | **STATIC PASS**; PDF generation not tested. |
| `/api/public/rooms/[token]/comments` | POST | Public Deal Room token | **STATIC PASS**; rate limit, bounded Zod fields, locked-after-approval check. |
| `/api/referrals` | GET | Workspace session; current user/workspace | **STATIC PASS**; live data scope not tested. |
| `/api/search` | GET | Workspace session; organization-scoped search | **STATIC PASS**; parameter abuse not fuzzed. |
| `/api/support/conversations` | GET, POST | AAL-aware user; customer-owned conversations | **STATIC PASS**; support DB behavior not integration-tested. |
| `/api/support/messages` | GET, POST | AAL-aware user; conversation ownership checked | **STATIC PASS**; bounded message body and message-query ownership; support tests pass. |
| `/api/tasks` | GET, POST | Workspace session; organization-scoped tasks | **STATIC PASS**; runtime role/RLS not tested. |
| `/api/templates` | GET | Workspace session | **STATIC PASS**; data visibility not integration-tested. |
| `/api/trash` | GET | Workspace session; organization-scoped data | **STATIC PASS**; retention/purge not integration-tested. |
| `/api/trash/restore` | POST | Workspace session; organization-scoped restore | **STATIC PASS**; input/state checks not live-tested. |
| `/api/v1/brands` | GET | API key with `brands:read`; Business-plan, feature and rate-limit checks | **STATIC PASS**; no API-key integration test. |
| `/api/v1/me` | GET | API key with `proposals:read`; Business-plan, feature and rate-limit checks | **STATIC PASS**; no API-key integration test. |
| `/api/v1/pitches` | GET | API key with `pitches:read`; Business-plan, feature and rate-limit checks | **STATIC PASS**; no API-key integration test. |
| `/api/v1/proposals` | GET, POST | API key with method-specific proposal scope; Business-plan and rate-limit checks | **STATIC PASS**; POST validates schema; no API-key integration test. |
| `/api/webhooks/midtrans` | POST | Midtrans SHA-512 signature; Production-mode guard | **STATIC PASS**; duplicate event ID handling and amount validation exist; valid signature not tested against Sandbox. |
| `/api/webhooks/scalev` | POST | Scalev signature validation | **STATIC PASS**; provider integration not tested. |
| `/auth/callback` | GET | Supabase one-time auth code exchange | **STATIC PASS**; live OAuth/email callback not tested. |

## Notes

- AAL2 is required for accounts whose next assurance level is `aal2`; accounts without an enrolled MFA factor can remain at AAL1.
- API-key endpoints use hashed keys, scope checks, subscription/feature gates, and rate limits in the shared API-key context.
- “Static PASS” is not a substitute for staging authorization tests, RLS validation, or fuzzing.

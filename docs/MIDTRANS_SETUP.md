# Midtrans Sandbox setup

The billing checkout uses Midtrans Snap's hosted redirect flow. It sends customers to Midtrans and relies on signed server notifications to activate a subscription; a browser redirect alone never marks a payment as paid.

## Environment variables

Set these in local `.env.local` and in Vercel Project Settings → Environment Variables:

- `MIDTRANS_SERVER_KEY`: server-side key from the Midtrans Sandbox dashboard. Never expose or commit this value.
- `MIDTRANS_ENVIRONMENT`: use `sandbox` only for local development. Vercel Production and Preview require `production`; Sandbox payments are rejected in deployed environments.
- `MIDTRANS_SANDBOX_TEST_AMOUNT`: optional positive integer override for local testing while `MIDTRANS_ENVIRONMENT=sandbox`. Never set it in a deployment.
- `NEXT_PUBLIC_APP_URL`: the app's public HTTPS URL in Vercel.
- `TAX_RATE_PPN`: tax rate used to calculate the Snap transaction total; defaults to `0.11`.

The hosted redirect flow does not need the Client Key in the application.

For a temporary low-value checkout test, set `MIDTRANS_SANDBOX_TEST_AMOUNT=1` locally. Both the plans page and checkout use that amount only in Sandbox; the configured Pro and Business prices remain unchanged for production payments. Remove the variable after testing.

## Database and notification URL

Apply `supabase/migrations/0028_midtrans_payment_support.sql` to the linked Supabase project before deploying the checkout. In the Midtrans Sandbox dashboard, set the Payment Notification URL to:

`https://<your-domain>/api/webhooks/midtrans`

The webhook validates Midtrans's SHA-512 signature and processes notifications idempotently. If processing fails, it queues a retry and returns an error so Midtrans can retry the notification. Never use a browser return URL as proof of payment.

## Test locally first

1. Use a development or staging Supabase database, not the production database. Apply the migration above to that database.
2. Put the Sandbox Server Key in local `.env.local`, set `MIDTRANS_ENVIRONMENT=sandbox`, and set `NEXT_PUBLIC_APP_URL=http://localhost:3000`.
3. Start the app with `npm run dev` and open `http://localhost:3000`.
4. Midtrans cannot send notifications directly to `localhost`. Start a temporary HTTPS tunnel to port 3000 (for example, `ngrok http 3000`) and set the Sandbox Payment Notification URL to `<tunnel-url>/api/webhooks/midtrans`.

Use the Sandbox credentials and Sandbox dashboard for this test. The tunnel only exposes the local app temporarily; it does not deploy the site to your main domain. If the tunnel URL changes, update the Sandbox notification URL.

## Main-domain maintenance rollout

Production defaults to maintenance when `MAINTENANCE_MODE` is unset; local development remains open by default. To explicitly control the mode, set `MAINTENANCE_MODE=true` or `false` in Vercel's Production Environment Variables and redeploy. Only active app admins can enter the workspace from the small **Akses tim** link; they must also have a workspace membership to use billing. Public media kits and Deal Rooms are temporarily unavailable. Use Sandbox only in local development with a non-production database. For Vercel Production and Preview, configure the Midtrans Production Server Key and `MIDTRANS_ENVIRONMENT=production`, or keep paid checkout disabled.

Sandbox notifications update payment, invoice, and subscription records in the Supabase database configured for that deployment. For main-domain testing, point the deployment at a staging Supabase project (with the team admin account and migration available) or use a dedicated test organization; do not run Sandbox checkout against customer production data.

## Important behavior

Each checkout is a one-time charge for one month. It does not automatically renew. Subscription activation and invoices happen only after a valid successful notification; pending transactions do not grant paid access.

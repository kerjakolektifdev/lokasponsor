# Fintar setup

Paid plan checkout uses Fintar Checkout. The server creates a payment request and redirects the customer to Fintar's hosted checkout. A signed webhook—not the browser return—activates the subscription.

## Environment variables

Set these in local `.env.local` and in Vercel Project Settings → Environment Variables:

- `FINTAR_SECRET_KEY`: server-side API key from Fintar. Use an `ft_test_` key locally and an `ft_live_` key for deployed payments. Never expose or commit it.
- `FINTAR_WEBHOOK_SECRET`: signing secret for the webhook endpoint configured in the same Fintar mode as the API key.
- `FINTAR_TEST_AMOUNT`: optional positive integer override for local test-key checkout amounts. Never set it in a deployment.
- `NEXT_PUBLIC_APP_URL`: the app's public URL. Live checkout requires HTTPS.
- `TAX_RATE_PPN`: tax rate used to calculate the transaction total; defaults to `0.11`.

Fintar determines test/live mode from the API key. Test keys are disabled in Vercel Preview and Production.

## Database and webhook

Apply `supabase/migrations/0031_fintar_payment_support.sql` to the linked Supabase project before deploying. In Fintar's Developer settings, create a webhook endpoint at:

`https://<your-domain>/api/webhooks/fintar`

Configure it for `payment.paid`, `payment.expired`, and `payment.failed`, and copy its signing secret into `FINTAR_WEBHOOK_SECRET`. Test and live modes have separate webhook endpoints and secrets. The handler validates `Fintar-Signature-V1` against the raw request body and enforces the five-minute timestamp window.

The checkout sends an idempotency key and stores the Fintar external order ID before creating the hosted checkout. Only a valid `payment.paid` event with the expected IDR amount activates a plan. Webhook events are deduplicated and queued for retry if processing fails. Fintar may deliver `payment.paid` after an expired or failed event, so those earlier events do not block later success.

## Test locally

1. Use a development or staging Supabase database and apply the migration there.
2. Put the Fintar Sandbox key and webhook signing secret in local `.env.local`. Set `NEXT_PUBLIC_APP_URL=http://localhost:3000`.
3. Optionally set `FINTAR_TEST_AMOUNT=10000` to reduce checkout totals while supporting QRIS and Virtual Account test methods.
4. Start the app with `npm run dev`. Fintar requires a public HTTPS webhook URL, including in Sandbox; use a temporary HTTPS tunnel to port 3000 and set its `/api/webhooks/fintar` URL in the Fintar Sandbox dashboard.
5. Test payments do not settle automatically. Use the simulation flow documented at [Fintar Test mode](https://fintar.id/docs/api/test-mode) to emit a signed test webhook.

Remove `FINTAR_TEST_AMOUNT` when testing with normal plan pricing.

## Go live

Complete Fintar account verification, switch the dashboard to Live, and set the `ft_live_` key and Live webhook signing secret in Vercel. Ensure `NEXT_PUBLIC_APP_URL` uses HTTPS. Keep the Sandbox key and webhook secret out of the deployed environment.

Midtrans webhook support remains available only for processing previously created Midtrans payments; new checkouts use Fintar. If those legacy events still need processing in a deployment, retain the Midtrans server key and set `MIDTRANS_ENVIRONMENT=production`.

## Payment behavior

Each checkout is a one-time charge for one month and does not automatically renew. Subscription activation and invoices happen only after a valid successful notification; pending transactions do not grant paid access.

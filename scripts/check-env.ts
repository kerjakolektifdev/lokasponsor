import { loadEnvConfig } from '@next/env';
import { z } from 'zod';
import { getSupabaseKeyRole } from '../src/lib/supabase/key-role';

loadEnvConfig(process.cwd());

const optionalString = (schema: z.ZodType<string> = z.string()) =>
  z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    schema.optional(),
  );

const schema = z.object({
  NEXT_PUBLIC_APP_URL: optionalString(z.string().url()),
  MAINTENANCE_MODE: optionalString(z.enum(['true', 'false'])),
  NEXT_PUBLIC_SUPABASE_URL: optionalString(z.string().url()),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: optionalString(),
  SUPABASE_SECRET_KEY: optionalString(),
  SUPABASE_DB_URL: optionalString(),
  SCALEV_WEBHOOK_SECRET: optionalString(),
  SCALEV_SIGNATURE_HEADER: optionalString(),
  SCALEV_API_KEY: optionalString(),
  SCALEV_CHECKOUT_URL_PRO: optionalString(z.string().url()),
  SCALEV_CHECKOUT_URL_BUSINESS: optionalString(z.string().url()),
  FINTAR_SECRET_KEY: optionalString(),
  FINTAR_WEBHOOK_SECRET: optionalString(),
  FINTAR_TEST_AMOUNT: optionalString(
    z
      .string()
      .regex(/^[1-9]\d*$/)
      .refine((value) => Number.isSafeInteger(Number(value)) && Number(value) >= 10_000),
  ),
  MIDTRANS_SERVER_KEY: optionalString(),
  MIDTRANS_ENVIRONMENT: optionalString(z.enum(['sandbox', 'production'])),
  UPSTASH_REDIS_REST_URL: optionalString(z.string().url()),
  UPSTASH_REDIS_REST_TOKEN: optionalString(),
  RESEND_API_KEY: optionalString(),
  EMAIL_FROM: optionalString(),
  CRON_SECRET: optionalString(z.string().min(32)),
  TRACKING_SIGNING_SECRET: optionalString(),
  OUTGOING_WEBHOOK_SIGNING_SECRET: optionalString(),
  IP_HASH_SALT: optionalString(),
  BACKUP_ENCRYPTION_KEY: optionalString(),
  INITIAL_ADMIN_EMAIL: optionalString(z.string().email()),
  SENTRY_DSN: optionalString(z.string().url()),
  NEXT_PUBLIC_ANALYTICS_ID: optionalString(),
  TAX_RATE_PPN: z.coerce.number().min(0).max(1).default(0.11),
  REFERRAL_REWARD_DAYS: z.coerce.number().int().positive().default(30),
  GRACE_DAYS: z.coerce.number().int().nonnegative().default(3),
  TRASH_RETENTION_DAYS: z.coerce.number().int().positive().default(30),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  process.stderr.write(`${parsed.error.message}\n`);
  process.exit(1);
}

const production = process.argv.includes('--production');
const env = parsed.data;
const errors: string[] = [];
const warnings: string[] = [];
const fintarTestKey = env.FINTAR_SECRET_KEY?.startsWith('ft_test_') ?? false;
const fintarLiveKey = env.FINTAR_SECRET_KEY?.startsWith('ft_live_') ?? false;

if (env.FINTAR_SECRET_KEY && !fintarTestKey && !fintarLiveKey) {
  errors.push('FINTAR_SECRET_KEY must start with ft_test_ or ft_live_.');
}
if (fintarLiveKey && env.FINTAR_TEST_AMOUNT) {
  errors.push('FINTAR_TEST_AMOUNT must not be set when using a Fintar live key.');
}
if (!production && env.NEXT_PUBLIC_SUPABASE_URL && !env.IP_HASH_SALT) {
  errors.push('IP_HASH_SALT is required when Supabase is configured.');
}
if (Boolean(env.NEXT_PUBLIC_SUPABASE_URL) !== Boolean(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)) {
  errors.push('Supabase URL and publishable key must be configured together.');
}
if (
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY &&
  getSupabaseKeyRole(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) !== 'anon'
) {
  errors.push('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be a publishable/anon key, never a secret key.');
}
if (env.SUPABASE_SECRET_KEY && getSupabaseKeyRole(env.SUPABASE_SECRET_KEY) !== 'service_role') {
  errors.push('SUPABASE_SECRET_KEY must be a server-only Supabase secret/service-role key.');
}

if (production) {
  const deployedVercelEnvironment = ['production', 'preview'].includes(process.env.VERCEL_ENV ?? '');
  if (deployedVercelEnvironment && fintarTestKey) {
    warnings.push(
      'Fintar test key is disabled in Preview and Production; use an ft_live_ key to enable deployed payments.',
    );
  }
  if (deployedVercelEnvironment && env.FINTAR_TEST_AMOUNT) {
    errors.push('FINTAR_TEST_AMOUNT is for local test-key checkouts only and must not be set in deployments.');
  }
  if (env.FINTAR_SECRET_KEY && !env.FINTAR_WEBHOOK_SECRET) {
    warnings.push(
      'FINTAR_WEBHOOK_SECRET missing: Fintar payments cannot activate subscriptions until it is configured.',
    );
  }
  if (env.NEXT_PUBLIC_APP_URL && !env.NEXT_PUBLIC_APP_URL.startsWith('https://')) {
    errors.push('NEXT_PUBLIC_APP_URL must use HTTPS in production.');
  }
  const requiredKeys = [
    'NEXT_PUBLIC_APP_URL',
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    'SUPABASE_SECRET_KEY',
    'CRON_SECRET',
    'OUTGOING_WEBHOOK_SIGNING_SECRET',
    'BACKUP_ENCRYPTION_KEY',
    'IP_HASH_SALT',
  ] as const;
  for (const key of requiredKeys) {
    if (!env[key]) errors.push(`${key} is required for production.`);
  }
  for (const key of ['OUTGOING_WEBHOOK_SIGNING_SECRET', 'BACKUP_ENCRYPTION_KEY'] as const) {
    if (env[key] && !/^[a-fA-F0-9]{64}$/.test(env[key])) {
      errors.push(`${key} must be exactly 32 bytes encoded as 64 hexadecimal characters.`);
    }
  }
  if (!env.SCALEV_WEBHOOK_SECRET || !env.SCALEV_API_KEY) {
    warnings.push('Scalev credentials missing: the Scalev integration remains unavailable.');
  }
  if (!env.FINTAR_SECRET_KEY) {
    warnings.push('Fintar secret key missing: Fintar checkout and payment processing must remain disabled.');
  }
  if (!env.RESEND_API_KEY) {
    warnings.push('Resend credentials missing: transactional email must remain disabled.');
  }
  if (!env.EMAIL_FROM) {
    warnings.push('EMAIL_FROM missing: configure a verified sender before enabling email.');
  }
}

if (errors.length) {
  process.stderr.write(`Environment validation failed:\n- ${errors.join('\n- ')}\n`);
  process.exit(1);
}

for (const warning of warnings) process.stderr.write(`WARNING: ${warning}\n`);
process.stdout.write(
  `Environment shape valid. Mode: ${production ? 'production' : 'development'}. Supabase: ${env.NEXT_PUBLIC_SUPABASE_URL ? 'configured' : 'not configured'}.\n`,
);

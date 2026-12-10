import 'server-only';
import { createHmac } from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';

type LoginFingerprints = {
  ipHash: string | null;
  deviceHash: string | null;
  subjectHash: string | null;
};

function hashValue(salt: string, value: string) {
  return createHmac('sha256', salt).update(value).digest('hex');
}

export function getLoginFingerprints(request: Request, email: string): LoginFingerprints {
  const salt = process.env.IP_HASH_SALT;
  if (!salt) {
    console.error('Login security telemetry is missing IP_HASH_SALT.');
    return { ipHash: null, deviceHash: null, subjectHash: null };
  }

  const forwardedIp =
    request.headers.get('x-vercel-forwarded-for') ??
    request.headers.get('x-real-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const userAgent = request.headers.get('user-agent')?.slice(0, 512) ?? '';

  return {
    ipHash: forwardedIp ? hashValue(salt, `ip:${forwardedIp}`) : null,
    deviceHash: userAgent ? hashValue(salt, `device:${userAgent}`) : null,
    subjectHash: hashValue(salt, `email:${email.trim().toLowerCase()}`),
  };
}

async function insertEvent(event: Record<string, unknown>, eventType: string) {
  try {
    const { error } = await createAdminClient().from('security_events').insert(event);
    if (error) {
      console.error('Failed to store login security event.', {
        eventType,
        code: error.code,
      });
    }
  } catch (error) {
    console.error('Failed to store login security event.', {
      eventType,
      errorName: error instanceof Error ? error.name : 'UnknownError',
    });
  }
}

export async function recordFailedLogin(
  fingerprints: LoginFingerprints,
  providerErrorCode: string | null,
) {
  const admin = createAdminClient();
  let recentFailures = 0;
  let anomalyCheckFailed = false;

  if (fingerprints.ipHash || fingerprints.subjectHash) {
    let query = admin
      .from('security_events')
      .select('id', { count: 'exact', head: true })
      .eq('event_type', 'login_failed')
      .gte('created_at', new Date(Date.now() - 10 * 60 * 1000).toISOString());

    if (fingerprints.ipHash && fingerprints.subjectHash) {
      query = query.or(
        `ip_hash.eq.${fingerprints.ipHash},subject_hash.eq.${fingerprints.subjectHash}`,
      );
    } else if (fingerprints.ipHash) {
      query = query.eq('ip_hash', fingerprints.ipHash);
    } else if (fingerprints.subjectHash) {
      query = query.eq('subject_hash', fingerprints.subjectHash);
    }

    const { count, error } = await query;
    if (error) {
      anomalyCheckFailed = true;
      console.error('Failed to check recent login failures.', { code: error.code });
    } else {
      recentFailures = count ?? 0;
    }
  }

  await insertEvent(
    {
      event_type: 'login_failed',
      severity: recentFailures >= 4 ? 'high' : 'warning',
      ip_hash: fingerprints.ipHash,
      device_hash: fingerprints.deviceHash,
      subject_hash: fingerprints.subjectHash,
      details: {
        channel: 'password',
        provider_error_code: providerErrorCode,
        anomaly_check_failed: anomalyCheckFailed,
      },
    },
    'login_failed',
  );

  if (!anomalyCheckFailed && recentFailures >= 4) {
    await insertEvent(
      {
        event_type: 'login_anomaly',
        severity: 'high',
        ip_hash: fingerprints.ipHash,
        device_hash: fingerprints.deviceHash,
        subject_hash: fingerprints.subjectHash,
        details: {
          reason: 'repeated_failed_logins',
          attempts_in_window: recentFailures + 1,
          window_minutes: 10,
        },
      },
      'login_anomaly',
    );
  }
}

export async function recordSuccessfulLogin(userId: string, fingerprints: LoginFingerprints) {
  const admin = createAdminClient();
  const { data: previousLogins, error } = await admin
    .from('security_events')
    .select('ip_hash,device_hash')
    .eq('event_type', 'login_success')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(25);

  if (error) {
    console.error('Failed to check previous login fingerprints.', { code: error.code });
  }

  const hasPriorLogin = Boolean(previousLogins?.length);
  const knownFingerprint = previousLogins?.some(
    (login) =>
      login.ip_hash === fingerprints.ipHash && login.device_hash === fingerprints.deviceHash,
  );
  const newFingerprint =
    hasPriorLogin && Boolean(fingerprints.ipHash && fingerprints.deviceHash) && !knownFingerprint;

  await insertEvent(
    {
      event_type: 'login_success',
      severity: 'info',
      user_id: userId,
      ip_hash: fingerprints.ipHash,
      device_hash: fingerprints.deviceHash,
      subject_hash: fingerprints.subjectHash,
      details: { channel: 'password' },
    },
    'login_success',
  );

  if (newFingerprint) {
    await insertEvent(
      {
        event_type: 'login_anomaly',
        severity: 'warning',
        user_id: userId,
        ip_hash: fingerprints.ipHash,
        device_hash: fingerprints.deviceHash,
        subject_hash: fingerprints.subjectHash,
        details: { reason: 'new_ip_or_device' },
      },
      'login_anomaly',
    );
  }
}

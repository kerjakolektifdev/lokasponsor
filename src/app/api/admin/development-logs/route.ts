import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getAdminContext } from '@/features/admin/services/admin-context';
import { createAdminClient } from '@/lib/supabase/admin';

const categorySchema = z.enum(['dev_update', 'deletion', 'feature', 'bugfix', 'error', 'security']);
const entrySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('entry'),
    category: categorySchema,
    title: z.string().trim().min(1).max(180),
    summary: z.string().trim().min(1).max(2000),
  }),
  z.object({
    action: z.literal('release'),
    summary: z.string().trim().min(1).max(2000),
  }),
]);

function nextVersion(currentVersion: string) {
  const match = /^v0\.(\d+)$/.exec(currentVersion);
  if (!match) return null;
  return `v0.${Number(match[1]) + 1}`;
}

export async function POST(request: NextRequest) {
  const context = await getAdminContext('devlog.write');
  if (!context) {
    return NextResponse.json({ error: { code: 'NOT_FOUND' } }, { status: 404 });
  }

  const parsed = entrySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: release, error: releaseError } = await admin
    .from('development_logs')
    .select('version')
    .eq('log_type', 'release')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (releaseError) {
    console.error('Unable to read current development log version.', { code: releaseError.code });
    return NextResponse.json({ error: { code: 'DEVLOG_UNAVAILABLE' } }, { status: 503 });
  }

  if (parsed.data.action === 'release') {
    const version = nextVersion(release?.version ?? 'v0.0');
    if (!version) {
      return NextResponse.json({ error: { code: 'VERSION_INVALID' } }, { status: 409 });
    }

    const { data: latestCommit, error: commitError } = await admin
      .from('development_logs')
      .select('commit_sha')
      .eq('log_type', 'commit')
      .not('commit_sha', 'is', null)
      .order('committed_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (commitError) {
      console.error('Unable to read the latest development commit.', { code: commitError.code });
      return NextResponse.json({ error: { code: 'DEVLOG_UNAVAILABLE' } }, { status: 503 });
    }
    if (!latestCommit?.commit_sha) {
      return NextResponse.json({ error: { code: 'GIT_HISTORY_NOT_SYNCED' } }, { status: 409 });
    }

    const { data, error } = await admin
      .from('development_logs')
      .insert({
        log_type: 'release',
        source: 'manual',
        version,
        category: 'dev_update',
        title: `${version} — Rilis baru`,
        summary: parsed.data.summary,
        details: { start_after_commit_sha: latestCommit.commit_sha },
        created_by: context.userId,
      })
      .select('id,version,title,summary,category,created_at')
      .single();
    if (error || !data) {
      console.error('Unable to create development log release.', { code: error?.code });
      return NextResponse.json({ error: { code: 'DEVLOG_WRITE_FAILED' } }, { status: 503 });
    }
    return NextResponse.json({ data, error: null }, { status: 201 });
  }

  const version = release?.version ?? 'v0.1';
  const { data, error } = await admin
    .from('development_logs')
    .insert({
      log_type: 'manual',
      source: 'manual',
      version,
      category: parsed.data.category,
      title: parsed.data.title,
      summary: parsed.data.summary,
      created_by: context.userId,
    })
    .select('id,version,title,summary,category,created_at')
    .single();
  if (error || !data) {
    console.error('Unable to create a development log entry.', { code: error?.code });
    return NextResponse.json({ error: { code: 'DEVLOG_WRITE_FAILED' } }, { status: 503 });
  }
  return NextResponse.json({ data, error: null }, { status: 201 });
}

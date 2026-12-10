import { execFileSync } from 'node:child_process';
import { classifyCommitCategory, summarizeFileChanges } from './dev-log-utils.mjs';

const supabaseUrl = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const repository = process.env.GITHUB_REPOSITORY;

if (!supabaseUrl || !secretKey || !repository) {
  console.warn('Development log sync skipped: configure SUPABASE_URL, SUPABASE_SECRET_KEY, and GITHUB_REPOSITORY.');
  process.exit(0);
}

const baseUrl = `${supabaseUrl.replace(/\/$/, '')}/rest/v1/development_logs`;
const headers = {
  apikey: secretKey,
  Authorization: `Bearer ${secretKey}`,
  'Content-Type': 'application/json',
};

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { ...headers, ...options.headers },
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Supabase dev-log request failed (${response.status}): ${body.slice(0, 500)}`);
  }
  return response;
}

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function getCommitFiles(sha) {
  const output = execFileSync(
    'git',
    ['diff-tree', '--root', '--no-commit-id', '--name-status', '--no-renames', '-r', '-z', sha],
    { encoding: 'utf8' },
  );
  const values = output.split('\0').filter(Boolean);
  const files = [];
  for (let index = 0; index + 1 < values.length; index += 2) {
    files.push({ status: values[index], path: values[index + 1] });
  }
  return files;
}

const releasesResponse = await request(
  '?log_type=eq.release&select=version,details,created_at&order=created_at.asc',
);
const releases = await releasesResponse.json();
const commits = git(['rev-list', '--reverse', 'HEAD']).split(/\r?\n/).filter(Boolean);
const commitIndexes = new Map(commits.map((sha, index) => [sha, index]));

function versionForCommit(index) {
  let version = 'v0.1';
  for (const release of releases) {
    const boundarySha = release.details?.start_after_commit_sha;
    const boundaryIndex = boundarySha ? commitIndexes.get(boundarySha) : -1;
    if (boundaryIndex !== undefined && index > boundaryIndex) version = release.version;
  }
  return version;
}

const records = [];
for (let index = 0; index < commits.length; index += 1) {
  const sha = commits[index];
  const metadata = git(['show', '-s', '--format=%an%x00%aI%x00%s', sha]).split('\0');
  const [author, committedAt, subject] = metadata;
  const changedFiles = getCommitFiles(sha);
  const category = classifyCommitCategory(subject, changedFiles);
  const summary = summarizeFileChanges(changedFiles);
  const commitUrl = `https://github.com/${repository}/commit/${sha}`;

  records.push({
    log_type: 'commit',
    source: 'github',
    version: versionForCommit(index),
    category,
    title: subject.slice(0, 180),
    summary,
    details: { file_count: changedFiles.length, files_truncated: changedFiles.length > 500 },
    commit_sha: sha,
    commit_message: subject,
    commit_url: commitUrl,
    author: author.slice(0, 120),
    changed_files: changedFiles.slice(0, 500),
    committed_at: committedAt,
  });
}

for (let index = 0; index < records.length; index += 100) {
  const batch = records.slice(index, index + 100);
  await request('?on_conflict=commit_sha', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify(batch),
  });
}

console.log(`Development log sync completed: ${records.length} repository commits checked.`);

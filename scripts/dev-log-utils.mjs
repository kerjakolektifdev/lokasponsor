export function classifyCommitCategory(subject, changedFiles = []) {
  const normalized = subject.trim().toLowerCase();
  if (/^(remove|delete)(\([^)]*\))?:/.test(normalized)) return 'deletion';
  if (/^security(\([^)]*\))?:/.test(normalized)) return 'security';
  if (/^(feat|feature)(\([^)]*\))?:/.test(normalized)) return 'feature';
  if (/^(fix|bugfix)(\([^)]*\))?:/.test(normalized)) return 'bugfix';
  if (/^error(\([^)]*\))?:/.test(normalized)) return 'error';
  if (changedFiles.some((file) => file.status === 'D')) return 'deletion';
  return 'dev_update';
}

export function summarizeFileChanges(changedFiles) {
  const counts = { A: 0, M: 0, D: 0, R: 0, other: 0 };
  for (const file of changedFiles) {
    const status = file.status[0];
    if (status === 'A' || status === 'M' || status === 'D' || status === 'R') {
      counts[status] += 1;
    } else {
      counts.other += 1;
    }
  }
  const parts = [];
  if (counts.A) parts.push(`${counts.A} added`);
  if (counts.M) parts.push(`${counts.M} updated`);
  if (counts.D) parts.push(`${counts.D} deleted`);
  if (counts.R) parts.push(`${counts.R} renamed`);
  if (counts.other) parts.push(`${counts.other} other`);
  return parts.length ? `Changed files: ${parts.join(', ')}.` : 'No file changes were detected.';
}

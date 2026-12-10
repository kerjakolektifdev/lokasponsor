import { describe, expect, it } from 'vitest';
import { classifyCommitCategory, summarizeFileChanges } from '../../scripts/dev-log-utils.mjs';

describe('development log commit classification', () => {
  it('maps conventional commit prefixes to the requested categories', () => {
    expect(classifyCommitCategory('feat(auth): add MFA', [])).toBe('feature');
    expect(classifyCommitCategory('fix: repair login redirect', [])).toBe('bugfix');
    expect(classifyCommitCategory('security: hash login telemetry', [])).toBe('security');
    expect(classifyCommitCategory('error: handle failed callback', [])).toBe('error');
    expect(classifyCommitCategory('remove: retire legacy route', [])).toBe('deletion');
  });

  it('detects deletions and summarizes changed file states', () => {
    const files = [
      { status: 'A', path: 'src/new.ts' },
      { status: 'M', path: 'src/app.ts' },
      { status: 'D', path: 'src/old.ts' },
    ];

    expect(classifyCommitCategory('cleanup old code', files)).toBe('deletion');
    expect(summarizeFileChanges(files)).toBe('Changed files: 1 added, 1 updated, 1 deleted.');
    expect(summarizeFileChanges([])).toBe('No file changes were detected.');
  });
});

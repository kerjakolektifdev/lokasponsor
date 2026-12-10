export type ChangedFile = {
  status: string;
  path?: string;
};

export type DevelopmentLogCategory =
  | 'deletion'
  | 'security'
  | 'feature'
  | 'bugfix'
  | 'error'
  | 'dev_update';

export function classifyCommitCategory(
  subject: string,
  changedFiles?: ChangedFile[],
): DevelopmentLogCategory;

export function summarizeFileChanges(changedFiles: ChangedFile[]): string;

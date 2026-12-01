/** What happened to one package of the release. */
export interface PublishRow {
  readonly name: string;
  readonly version: string;
  readonly outcome:
    | 'dry run'
    | 'staged'
    | 'already published'
    | 'already staged'
    | 'refused as staged'
    | 'failed'
    | 'not attempted';
  readonly stageId?: string;
  /** npm's error code line and the next on failure, or how the version was seen or staged. */
  readonly detail?: string;
}

/** 0 when every row ended well; 1 otherwise, also for a refusal seen only in the registry's words ('refused as staged'). */
export function exitCodeOf(rows: readonly PublishRow[]): 0 | 1 {
  const green: readonly string[] = ['dry run', 'staged', 'already published', 'already staged'];
  return rows.some((row) => !green.includes(row.outcome)) ? 1 : 0;
}

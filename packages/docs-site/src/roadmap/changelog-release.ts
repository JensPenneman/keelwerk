/** One release heading of CHANGELOG.md. */
export interface ChangelogRelease {
  readonly version: string;
  readonly date: string;
  readonly line: number;
}

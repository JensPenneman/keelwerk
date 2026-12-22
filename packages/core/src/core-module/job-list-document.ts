import type { JobRecordDocument } from './job-record-document.ts';

/** What `core.jobList` answers: at most `limit` jobs; `truncated` when more matched. */
export interface JobListDocument {
  readonly items: readonly JobRecordDocument[];
  readonly truncated: boolean;
}

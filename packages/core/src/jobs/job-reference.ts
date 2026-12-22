import type { JobId } from '../storage/job-id.ts';

/** How an operator names one job (answer 3 of WP-83): ids repeat across namespaces. */
export interface JobReference {
  readonly namespace?: string | undefined;
  readonly id: JobId;
}

import type { WireError } from '../errors/wire-error.ts';
import type { JobExplanation } from '../jobs/job-explanation.ts';
import type { JobFinish } from '../storage/job-record.ts';
import type { JobRecordDocument } from './job-record-document.ts';

/** What `core.jobExplanation` answers: why a job waits, with the job itself when the queue still keeps it. */
export interface JobExplanationDocument {
  readonly id: string;
  readonly namespace: string;
  readonly state: JobExplanation['state'];
  readonly waitingFor:
    | Extract<JobExplanation, { readonly state: 'available' }>['waitingFor']
    | null;
  /** One sentence for every state. */
  readonly detail: string;
  readonly dueAt: string | null;
  readonly behindKey: string | null;
  readonly worker: string | null;
  readonly leaseUntil: string | null;
  readonly error: WireError | null;
  /** The history row's outcome, cancelled included; null without one. */
  readonly outcome: JobFinish['outcome'] | null;
  readonly job: JobRecordDocument | null;
}

import type { JobExplanationDocument } from '../core-module/job-explanation-document.ts';
import type { JobExplanation } from '../jobs/job-explanation.ts';
import type { JobRecord } from '../storage/job-record.ts';
import { jobRecordDocumentOf } from './job-record-document-of.ts';

function detailOf(explanation: JobExplanation, record: JobRecord | undefined): string {
  switch (explanation.state) {
    case 'scheduled':
      return `scheduled for ${explanation.dueAt.toString()}`;
    case 'available':
      return explanation.detail;
    case 'waiting':
      return `waits behind the earlier job of the key "${explanation.behindKey}"`;
    case 'running':
      return `running on worker ${explanation.worker} with its lease until ${explanation.leaseUntil.toString()}`;
    case 'dead':
      return `dead: ${explanation.error.message}`;
    case 'gone': {
      const outcome = record?.finished?.outcome;
      return outcome === undefined
        ? 'the queue keeps no row of this job and no history of it'
        : `the job finished as ${outcome}; the queue keeps no row of it`;
    }
  }
}

/** The document of an explanation: one `detail` sentence for every state, the history's outcome and the job's own document when the queue still keeps it. */
export function jobExplanationDocumentOf(
  explanation: JobExplanation,
  record: JobRecord | undefined,
  id: string,
  namespace: string,
): JobExplanationDocument {
  return {
    id,
    namespace,
    state: explanation.state,
    waitingFor: explanation.state === 'available' ? explanation.waitingFor : null,
    detail: detailOf(explanation, record),
    dueAt: explanation.state === 'scheduled' ? explanation.dueAt.toString() : null,
    behindKey: explanation.state === 'waiting' ? explanation.behindKey : null,
    worker: explanation.state === 'running' ? explanation.worker : null,
    leaseUntil: explanation.state === 'running' ? explanation.leaseUntil.toString() : null,
    error: explanation.state === 'dead' ? explanation.error : null,
    outcome: record?.finished?.outcome ?? null,
    job: record === undefined ? null : jobRecordDocumentOf(record, namespace),
  };
}

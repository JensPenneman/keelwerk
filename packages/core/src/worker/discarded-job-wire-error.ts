import type { WireError } from '../errors/wire-error.ts';

/**
 * The error an operator's discard of a dead job ends it with (9.5.4): written into its `dead`
 * history row when retention had removed it, and the failure of the job's own `accepted` receipt.
 */
export const discardedJobWireError: WireError = {
  kind: 'unavailable',
  code: 'core.job_discarded',
  message: 'An operator discarded the job.',
  retryable: false,
  requestId: '',
};

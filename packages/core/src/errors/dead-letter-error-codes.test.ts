import { describe, expect, it } from 'vitest';
import { depthBoundWireError } from '../reactions/depth-bound-wire-error.ts';
import { coreErrorCodes } from './core-error-codes.ts';

describe('the codes of dead letters', () => {
  it('registers core.job_discarded as unavailable and not retryable', () => {
    expect(coreErrorCodes['core.job_discarded']).toEqual({
      kind: 'unavailable',
      message: 'An operator discarded the job.',
      retryable: false,
    });
  });

  it('registers core.depth_bound as internal', () => {
    expect(coreErrorCodes['core.depth_bound'].kind).toBe('internal');
    expect(coreErrorCodes['core.depth_bound'].retryable).toBeUndefined();
  });

  it('depthBoundWireError carries the registered kind and message and an empty request id', () => {
    expect(depthBoundWireError).toEqual({
      kind: coreErrorCodes['core.depth_bound'].kind,
      code: 'core.depth_bound',
      message: coreErrorCodes['core.depth_bound'].message,
      retryable: false,
      requestId: '',
    });
  });
});

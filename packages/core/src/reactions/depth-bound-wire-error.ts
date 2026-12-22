import type { WireError } from '../errors/wire-error.ts';

/**
 * The error of a reaction job kept as a dead letter because its chain of asynchronous reactions
 * reached the depth bound (7.7). The store's dead letter carries it as it is.
 */
export const depthBoundWireError: WireError = {
  kind: 'internal',
  code: 'core.depth_bound',
  message: 'A chain of asynchronous reactions reached its depth bound.',
  retryable: false,
  requestId: '',
};

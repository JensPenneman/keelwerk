import { KeelwerkError } from '../errors/keelwerk-error.ts';

/**
 * The recorded error of a finished receipt, answered again to a worker's run of the job that meets
 * it (section 7.5). It is a class of its own so the worker tells it from the same error raised by a
 * run: the command did not run, and every later attempt would answer the same, so the job ends
 * `failed` with it at once, never retried and never read as a lost lease of its own. The error is
 * what the receipt keeps: already the closed projection the job stores (D9).
 */
export class ReplayedJobFailure extends KeelwerkError {}

import type { RequestState } from './request-state.ts';

/** One server span per request plus the request metrics (section 16.11). */
export interface RequestTelemetry {
  /**
   * Opens the span and counts the request. `run` makes the span the active context for the work it
   * wraps, so every span that work opens hangs under it; `finish` ends the span and the count with
   * the final status.
   */
  begin(
    request: Request,
    state: RequestState,
  ): { run<T>(work: () => T): T; finish(status: number): void };
}

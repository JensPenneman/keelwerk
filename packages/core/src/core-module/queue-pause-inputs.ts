/** The input of `core.pauseQueue` (S-121). */
export type PauseQueueInput = {
  readonly queue: string;
  readonly namespace?: string | undefined;
  readonly scopeId?: string | undefined;
  readonly reason: string;
};

/** The input of `core.resumeQueue` (S-121). */
export type ResumeQueueInput = {
  readonly queue: string;
  readonly namespace?: string | undefined;
  readonly scopeId?: string | undefined;
};

/** The job queries the runtime answers (answerJobQueries). */
export const jobQueries: ReadonlySet<string> = new Set([
  'core.jobStats',
  'core.jobLanes',
  'core.jobList',
  'core.jobExplanation',
]);

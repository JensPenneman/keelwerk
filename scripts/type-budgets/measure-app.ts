import type { Budgets } from './evaluate-budgets.ts';
import { measureProgram } from './measure-program.ts';

/** The count of one app line: its `include` program, less its `without` program when it names one. */
export function measureApp(repo: string, app: Budgets['apps'][string], scratch: string): number {
  const counted = measureProgram(repo, app.include, scratch);
  return app.without === undefined ? counted : counted - measureProgram(repo, app.without, scratch);
}

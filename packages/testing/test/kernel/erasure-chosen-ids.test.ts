import { afterEach, describe } from 'vitest';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { backendApp } from './support/erasure-backend-app.ts';
import { chosenIdCases } from './support/erasure-chosen-id-cases.ts';

let stops: (() => Promise<void>)[] = [];
afterEach(async () => {
  await Promise.allSettled(stops.map((stop) => stop()));
  stops = [];
});

for (const adapter of ['memory', 'pglite'] as const) {
  describe(`rows whose creator named their id, on ${adapter} (14.7.5)`, () => {
    chosenIdCases(
      {
        start: async ({ worker, sink }) => {
          const runtime = await startTestRuntime(backendApp, {
            adapter,
            operators: true,
            workers: true,
            tenants: ['acme', 'globex'],
            eventWorkers: [worker],
            ledgers: [sink],
          });
          stops.push(() => runtime.stop());
          return runtime;
        },
      },
      adapter,
    );
  });
}

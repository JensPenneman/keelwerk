import { describe } from 'vitest';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { backendApp } from './support/erasure-backend-app.ts';
import { chosenIdCases } from './support/erasure-chosen-id-cases.ts';
import { useRestartDatabase } from './support/restart-kit.ts';

describe('rows whose creator named their id, on PostgreSQL (14.7.5)', () => {
  const { stops, external } = useRestartDatabase();
  chosenIdCases(
    {
      start: async ({ worker, sink }) => {
        const runtime = await startTestRuntime(backendApp, {
          external: external(),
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
    'postgres',
  );
});

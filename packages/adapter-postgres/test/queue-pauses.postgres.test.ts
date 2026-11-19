import { queuePauseCases } from '@keelwerk/testing';
import { storeHarness } from './support/store-harness.ts';

const { run, read } = storeHarness('stores_queue_pauses');

// The same store cases as the conformance suite and the PGlite test, on the real control root; the
// take cases run in conformance.postgres.test.ts on the namespace of an app.
queuePauseCases({ run, read }, { table: true, jobs: false });

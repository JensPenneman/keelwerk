import { expectTypeOf, test } from 'vitest';
import type { Condition } from '../conditions/condition.ts';
import type { ConditionOp } from '../conditions/condition-op.ts';
import type { ControlLedger } from '../control/control-ledger.ts';
import type { NamespaceIdentities } from '../control/namespace-identities.ts';
import type { QueuePauses } from '../control/queue-pauses.ts';
import type { ScopeMarks } from '../control/scope-marks.ts';
import type { ApiUsageStore } from './api-usage-store.ts';
import type { ControlLeaseStore } from './control-lease-store.ts';
import type { CounterStore } from './counter-store.ts';
import type { EntityDescriptor } from './entity-descriptor.ts';
import type { JobOutcome } from './job-outcome.ts';
import type { JobStore } from './job-store.ts';
import type { MigrationStep } from './migration-step.ts';
import type { ReceiptOutcome } from './receipt-outcome.ts';
import type { RetentionRunStore } from './retention-run-store.ts';
import type { RowPage } from './row-page.ts';
import type { RowQuery } from './row-query.ts';
import type { RowStore } from './row-store.ts';
import type { ScopeKeyStore } from './scope-key-store.ts';
import type { StreamRecordStore } from './stream-record-store.ts';
import type { Unit } from './unit.ts';

test('Unit has exactly the members of S-03', () => {
  expectTypeOf<keyof Unit>().toEqualTypeOf<
    | 'namespace'
    | 'scope'
    | 'readOnly'
    | 'rows'
    | 'events'
    | 'receipts'
    | 'jobs'
    | 'consumers'
    | 'usage'
    | 'buckets'
    | 'keys'
    | 'serials'
    | 'streams'
    | 'scopeKeys'
    | 'apiUsage'
    | 'ledger'
    | 'counters'
    | 'identities'
    | 'marks'
    | 'retentionRuns'
    | 'leases'
    | 'pauses'
    | 'nested'
    | 'afterCommit'
  >();
  expectTypeOf<Unit['scopeKeys']>().toEqualTypeOf<ScopeKeyStore | undefined>();
  expectTypeOf<Unit['apiUsage']>().toEqualTypeOf<ApiUsageStore | undefined>();
  expectTypeOf<Unit['retentionRuns']>().toEqualTypeOf<RetentionRunStore | undefined>();
  expectTypeOf<Unit['counters']>().toEqualTypeOf<CounterStore | undefined>();
  expectTypeOf<Unit['identities']>().toEqualTypeOf<NamespaceIdentities | undefined>();
  expectTypeOf<Unit['marks']>().toEqualTypeOf<ScopeMarks | undefined>();
  expectTypeOf<Unit['leases']>().toEqualTypeOf<ControlLeaseStore | undefined>();
  expectTypeOf<Unit['pauses']>().toEqualTypeOf<QueuePauses | undefined>();
  expectTypeOf<Unit['ledger']>().toEqualTypeOf<ControlLedger | undefined>();
  expectTypeOf<Unit['jobs']>().toEqualTypeOf<JobStore>();
  expectTypeOf<Unit['streams']>().toEqualTypeOf<StreamRecordStore>();
});

test('ControlLeaseStore has hold, renew, release, total and expire', () => {
  expectTypeOf<keyof ControlLeaseStore>().toEqualTypeOf<
    'hold' | 'renew' | 'release' | 'total' | 'expire'
  >();
});

test('JobStore has the members of S-03, the schedules (M2) and the erasure purge', () => {
  expectTypeOf<keyof JobStore>().toEqualTypeOf<
    | 'provisionGroup'
    | 'enqueue'
    | 'cancel'
    | 'promote'
    | 'take'
    | 'heartbeat'
    | 'complete'
    | 'stats'
    | 'queued'
    | 'keyed'
    | 'schedules'
    | 'purgeForPrincipals'
    | 'purgeHistory'
    | 'readied'
    | 'release'
    | 'inspect'
    | 'lanes'
    | 'replay'
    | 'discard'
    | 'bury'
    | 'keptForPrincipals'
  >();
});

test('a positioned query returns the position of its page', () => {
  expectTypeOf<RowQuery['positioned']>().toEqualTypeOf<true | undefined>();
  expectTypeOf<RowPage['position']>().toEqualTypeOf<bigint | undefined>();
});

test('the row store takes the shared condition AST', () => {
  expectTypeOf<RowQuery['where']>().toEqualTypeOf<Condition | undefined>();
  expectTypeOf<Parameters<RowStore['count']>[1]>().toEqualTypeOf<Condition | undefined>();
  expectTypeOf<Parameters<RowStore['find']>[0]>().toEqualTypeOf<EntityDescriptor>();
});

test('the discriminants of the stored formats are pinned', () => {
  type Op =
    | 'eq'
    | 'ne'
    | 'lt'
    | 'lte'
    | 'gt'
    | 'gte'
    | 'in'
    | 'nin'
    | 'contains'
    | 'startsWith'
    | 'isNull'
    | 'and'
    | 'or'
    | 'not'
    | 'some'
    | 'none'
    | 'every'
    | 'is'
    | 'never';
  expectTypeOf<Condition['op']>().toEqualTypeOf<Op>();
  expectTypeOf<ConditionOp>().toEqualTypeOf<Op>();
  expectTypeOf<JobOutcome['kind']>().toEqualTypeOf<'succeeded' | 'retry' | 'failed' | 'dead'>();
  expectTypeOf<MigrationStep['op']>().toEqualTypeOf<
    | 'createTable'
    | 'dropTable'
    | 'addColumn'
    | 'dropColumn'
    | 'alterColumn'
    | 'copyColumn'
    | 'createIndex'
    | 'dropIndex'
    | 'addForeignKey'
    | 'dropForeignKey'
    | 'enableMergeState'
    | 'rebuild'
    | 'sql'
  >();
  expectTypeOf<ReceiptOutcome['ok']>().toEqualTypeOf<boolean>();
  expectTypeOf<Extract<ReceiptOutcome, { ok: true; ref: unknown }>['ref']>().toEqualTypeOf<{
    readonly entity: string;
    readonly id: string;
    readonly version: number;
  }>();
  expectTypeOf<Extract<ReceiptOutcome, { ok: false }>['error']>().not.toBeAny();
});

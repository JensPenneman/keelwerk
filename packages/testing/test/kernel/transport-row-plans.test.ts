import type { ActionEntry, RuleEntry } from '@keelwerk/core';
import { afterAll, describe, expect, test } from 'vitest';
import { conformanceApp } from '../../src/fixtures/index.ts';
import { bea, callerOf, carol, denyOver, started, unwrapped } from './support/transport-kit.ts';
import { startWatched } from './support/worker-kit.ts';

type Conformance = typeof conformanceApp;

function appWith(rule: RuleEntry, asyncReserve = false): Conformance {
  const reserve = conformanceApp.registry.actions.get('library.book.reserve');
  if (reserve === undefined) throw new Error('the fixture has no library.book.reserve');
  return {
    ...conformanceApp,
    registry: {
      ...conformanceApp.registry,
      rules: new Map([...conformanceApp.registry.rules, [rule.id, rule]]),
      actions: asyncReserve
        ? new Map([
            ...conformanceApp.registry.actions,
            ['library.book.reserve', { ...reserve, execution: 'async' } as ActionEntry],
          ])
        : conformanceApp.registry.actions,
    },
  };
}

afterAll(async () => {
  for (const runtime of started) await runtime.stop();
});

async function startWith(rule: RuleEntry, asyncReserve = false) {
  const { runtime, spy } = await startWatched({
    app: appWith(rule, asyncReserve),
    ...(asyncReserve ? { workers: { queues: ['commands'] } } : {}),
  });
  started.push(runtime);
  return { runtime, spy, call: callerOf(runtime) };
}

describe('the transport of a call reaches the row plans of the call', () => {
  test('an owner over Y reads their own loans and another person none, with a deny bound to X', async () => {
    const { call } = await startWith(denyOver('x'));
    await unwrapped(
      call(
        'loans.lend',
        { bookTitle: 'Ulysses', dueAt: Temporal.Instant.from('2027-01-01T00:00:00Z') },
        bea,
        'y',
      ),
    );
    const mine = await unwrapped<{ items: { id: string }[] }>(
      call('loans.loan.query', {}, bea, 'y'),
    );
    expect(mine.items).toHaveLength(1);
    const [loan] = mine.items;
    if (loan === undefined) throw new Error('bea has no loan');
    const got = await unwrapped<{ list: { id: string }[]; notFound: string[] }>(
      call('loans.loan.get', { ids: [loan.id] }, bea, 'y'),
    );
    expect(got.list.map((row) => row.id)).toEqual([loan.id]);
    const theirs = await unwrapped<{ items: unknown[] }>(call('loans.loan.query', {}, carol, 'y'));
    expect(theirs.items).toEqual([]);
    const missed = await unwrapped<{ list: unknown[]; notFound: string[] }>(
      call('loans.loan.get', { ids: [loan.id] }, carol, 'y'),
    );
    expect(missed).toMatchObject({ list: [], notFound: [loan.id] });
    // Over the bound transport the gate refuses the same read.
    expect(await call('loans.loan.query', {}, bea, 'x')).toMatchObject({
      ok: false,
      error: { kind: 'forbidden' },
    });
  });

  test('an entity command over Y finds its target and its output row is shaped; over X the gate refuses it', async () => {
    const { call } = await startWith(denyOver('x'));
    const book = await unwrapped<{ id: string }>(
      call('library.book.create', { title: 'Dune', isbn: '1', addedBy: 'bea' }, bea, 'y'),
    );
    const reserved = await unwrapped<{ id: string; reservedBy: string }>(
      call('library.book.reserve', { id: book.id }, bea, 'y'),
    );
    expect(reserved).toMatchObject({ id: book.id, reservedBy: 'bea' });
    expect(await call('library.book.reserve', { id: book.id }, bea, 'x')).toMatchObject({
      ok: false,
      error: { kind: 'forbidden' },
    });
  });

  test('a job accepted over Y loads its target under Y', async () => {
    const accepted = '00000000-0000-7000-8000-0000000000a1';
    const { runtime, spy, call } = await startWith(denyOver('x'), true);
    const book = await unwrapped<{ id: string }>(
      call('library.book.create', { title: 'Dune', isbn: '1', addedBy: 'bea' }, bea, 'y'),
    );
    const receipt = await call('library.book.reserve', { id: book.id }, bea, 'y', accepted);
    expect(receipt).toMatchObject({ ok: true, receipt: { status: 'accepted' } });
    expect(await runtime.drainJobs()).toBe(1);
    expect(spy.completions.map((entry) => entry.outcome)).toEqual([{ kind: 'succeeded' }]);
  });

  test('a row-level deny bound to Y applies inside a job accepted over Y', async () => {
    const accepted = '00000000-0000-7000-8000-0000000000a2';
    const { runtime, spy, call } = await startWith(
      denyOver('y', () => ({ title: 'Dune' }), ['library.book.reserve']),
      true,
    );
    const book = await unwrapped<{ id: string }>(
      call('library.book.create', { title: 'Dune', isbn: '1', addedBy: 'bea' }, bea, 'z'),
    );
    const receipt = await call('library.book.reserve', { id: book.id }, bea, 'y', accepted);
    expect(receipt).toMatchObject({ ok: true, receipt: { status: 'accepted' } });
    expect(await runtime.drainJobs()).toBe(1);
    expect(spy.completions.map((entry) => entry.outcome)).toEqual([
      expect.objectContaining({
        kind: 'failed',
        error: expect.objectContaining({ kind: 'not_found' }),
      }),
    ]);
  });

  test('the newState of a generated set over Y is accepted as ifInState by a second set over Y', async () => {
    const { call } = await startWith(denyOver('x'));
    const created = await unwrapped<{ id: string }>(
      call('library.book.create', { title: 'Dune', isbn: '1', addedBy: 'bea' }, bea, 'y'),
    );
    const { state } = await unwrapped<{ state: string }>(
      call('library.book.get', { ids: [created.id] }, bea, 'y'),
    );
    const first = await unwrapped<{ newState: string }>(
      call(
        'library.book.set',
        { ifInState: state, create: [{ title: 'B', isbn: '2', addedBy: 'bea' }] },
        bea,
        'y',
      ),
    );
    const second = await call(
      'library.book.set',
      { ifInState: first.newState, create: [{ title: 'C', isbn: '3', addedBy: 'bea' }] },
      bea,
      'y',
    );
    expect(second).toMatchObject({ ok: true });
  });
});

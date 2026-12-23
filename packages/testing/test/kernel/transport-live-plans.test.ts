import type { LiveFrame } from '@keelwerk/core';
import {
  contracts,
  defineApp,
  defineEntity,
  defineModule,
  defineModuleBase,
  defineQuery,
  defineRule,
  defineSubscription,
  field,
  mapItems,
  pageOf,
  shape,
} from '@keelwerk/core';
import { live } from '@keelwerk/live';
import { afterAll, describe, expect, test } from 'vitest';
import { library, loans } from '../../src/fixtures/index.ts';
import { loanEvents } from '../../src/fixtures/modules/loans/src/conditional/when-live/actions/loan-events.ts';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { testCarrier } from '../../src/harness/test-carrier.ts';
import { testOperator } from '../../src/harness/test-operator.ts';
import { bea, callerOf, denyOver, started, unwrapped, withRule } from './support/transport-kit.ts';

afterAll(async () => {
  for (const runtime of started) await runtime.stop();
});

const lendOver = (call: ReturnType<typeof callerOf>, transport: string) =>
  call(
    'loans.lend',
    { bookTitle: 'Ulysses', dueAt: Temporal.Instant.from('2027-01-01T00:00:00Z') },
    bea,
    transport,
  );

/** An app with the deny bound to X, started and stopped with the file. */
async function liveRuntime(app: Parameters<typeof startTestRuntime>[0]) {
  const runtime = await startTestRuntime(app, {
    tenants: ['acme'],
    operators: true,
    workers: true,
  });
  started.push(runtime);
  return runtime;
}

/** The frames a subscription over Y gets: up to its head, and the next one when `write` runs after the head. */
async function subscribedOverY(
  runtime: Awaited<ReturnType<typeof liveRuntime>>,
  action: string,
  input: unknown,
  write: () => Promise<unknown>,
  writtenAfterHead = false,
  framesAfterHead = 1,
) {
  const abort = new AbortController();
  const iterator = runtime.invoker
    .subscribe<unknown, unknown>({
      action,
      input,
      carrier: { ...testCarrier(runtime.tenants.acme, bea), transport: 'y' },
      requestId: crypto.randomUUID(),
      signal: abort.signal,
    })
    [Symbol.asyncIterator]();
  const frames: LiveFrame<unknown>[] = [];
  try {
    if (!writtenAfterHead) await write();
    for (;;) {
      const step = await iterator.next();
      if (step.done === true) break;
      frames.push(step.value);
      if ('control' in step.value && step.value.control === 'head') break;
    }
    if (writtenAfterHead) {
      await write();
      for (let seen = 0; seen < framesAfterHead; seen += 1) {
        const step = await iterator.next();
        if (step.done === true) break;
        frames.push(step.value);
      }
    }
  } finally {
    abort.abort();
    await iterator.return?.();
  }
  return JSON.stringify(frames);
}

describe('the live views of a call are issued and checked under its transport', () => {
  const liveLoans = () =>
    withRule(defineApp({ id: 'live-conformance', modules: [live, library, loans] }), {
      ...denyOver('x'),
    });

  const loansOverY = async (
    writtenAfterHead: boolean,
    action: string,
    input: unknown,
    close = false,
  ) => {
    const runtime = await liveRuntime(liveLoans());
    const call = callerOf(runtime);
    return subscribedOverY(
      runtime,
      action,
      input,
      async () => {
        await lendOver(call, 'y');
        if (!close) return;
        await unwrapped(
          runtime.invoker.invoke({
            action: 'loans.closeAll',
            input: { borrower: bea.subject },
            carrier: {
              ...testCarrier(runtime.tenants.acme, testOperator('olive')),
              transport: 'y',
            },
            requestId: crypto.randomUUID(),
            commandId: crypto.randomUUID(),
            prefer: 'async',
            signal: new AbortController().signal,
          }),
        );
        await runtime.drainJobs();
      },
      writtenAfterHead,
      close ? 2 : 1,
    );
  };

  test('a watch over Y delivers the own loans of the caller, with a deny bound to X', async () => {
    expect(await loansOverY(false, 'loans.loan.watch', { from: 'beginning' })).toContain('Ulysses');
  });

  test('a custom subscription over Y delivers the own loan lent after its head, with a deny bound to X', async () => {
    const text = await loansOverY(true, 'loans.loanEvents', {});
    expect(text).toContain('"kind":"created"');
  });

  test('a custom subscription reports a lent loan and then its closing over Y (smoke)', async () => {
    const text = await loansOverY(true, 'loans.loanEvents', {}, true);
    expect(text.indexOf('"kind":"created"')).toBeGreaterThan(-1);
    expect(text.indexOf('"kind":"closed"')).toBeGreaterThan(text.indexOf('"kind":"created"'));
    expect(text.match(/"kind":"/g)).toHaveLength(2);
  });

  test('the loan events subscription maps only a created loan and a change into the closed state', () => {
    const ctx = {
      principal: { subject: bea.subject },
      live: { entity: () => ({ kind: 'liveSource' }) },
    };
    const { source } = loanEvents.spec as {
      readonly source: (input: unknown, ctx: unknown, resume: undefined) => unknown;
    };
    const mapper = source({}, ctx, undefined) as {
      readonly map: (change: unknown) => unknown;
    };
    const row = (state: string) => ({ state });
    const changes = [
      { type: 'created', id: 'l1', row: row('open') },
      { type: 'changed', id: 'l1', row: row('open') },
      { type: 'changed', id: 'l1', row: row('closed') },
      { type: 'archived', id: 'l1', row: row('closed') },
      { type: 'restored', id: 'l1', row: row('closed') },
      { type: 'removed', id: 'l1' },
    ];
    expect(changes.map(mapper.map)).toEqual([
      { loanId: 'l1', kind: 'created' },
      undefined,
      { loanId: 'l1', kind: 'closed' },
      undefined,
      undefined,
      undefined,
    ]);
  });

  const note = defineEntity({
    prefix: 'note',
    fields: { owner: field.string().index(), title: field.string() },
  });
  const notesBase = defineModuleBase({ id: 'notes', version: '0.1.0', entities: { note } });
  const peek = defineQuery(notesBase, note, {
    input: shape({}),
    output: pageOf(note),
    read: (_input, ctx) =>
      ctx.load.notes.note.forCaller().query({ sort: [{ field: 'id', direction: 'asc' }] }),
  });
  const notes = defineModule(notesBase, {
    entityActions: { note: { peek } },
    policies: {
      note: {
        mine: defineRule(notesBase, note, {
          effect: 'allow',
          actions: ['read', 'peek'],
          principal: 'user',
        }),
        writers: defineRule(notesBase, note, {
          effect: 'allow',
          actions: ['write'],
          principal: 'user',
        }),
      },
    },
  });

  test('a custom query over Y loads the rows and checks its page as a generated query does', async () => {
    type Page = { items: { owner: string }[]; queryState: string };
    const app = withRule(defineApp({ id: 'notes-app', modules: [notes] }), {
      ...denyOver('x'),
      id: 'notes.noUserOver.x',
      module: 'notes',
    });
    const runtime = await startTestRuntime(app, { tenants: ['acme'], operators: true });
    started.push(runtime);
    const call = callerOf(runtime);
    await unwrapped(call('notes.note.create', { owner: 'bea', title: 'mine' }, bea, 'y'));
    const custom = await unwrapped<Page>(call('notes.note.peek', {}, bea, 'y'));
    const generated = await unwrapped<Page>(
      call('notes.note.query', { filter: {}, sort: ['id'] }, bea, 'y'),
    );
    expect(custom.items.map((item) => item.owner)).toEqual(['bea']);
    expect(custom.queryState).toBe(generated.queryState);
  });
});

describe('the source context of a subscription over Y, with a deny bound to X', () => {
  const noteBase = defineModuleBase({
    id: 'tally',
    version: '0.1.0',
    requires: [contracts.live],
    entities: { note: defineEntity({ prefix: 'tn', fields: { owner: field.string() } }) },
  });
  const noteEntity = noteBase.entities.note;
  const feed = defineSubscription(noteBase, {
    event: shape({ noteId: field.string(), may: field.boolean() }),
    principal: 'user',
    source: (_input, ctx, resume) =>
      mapItems(
        ctx.live.entity('tally', 'note', { from: 'beginning', after: resume }),
        (change) => ({ noteId: change.id, may: ctx.ability.can('tally.note.get') }),
      ),
  });
  const tally = defineModule(noteBase, {
    actions: { feed },
    policies: {
      feed: { open: defineRule(noteBase, feed, { effect: 'allow', principal: 'user' }) },
      note: {
        open: defineRule(noteBase, noteEntity, {
          effect: 'allow',
          actions: ['read', 'write'],
          principal: 'user',
        }),
      },
    },
  });

  test('the ability of a source over Y answers under Y', async () => {
    const app = withRule(defineApp({ id: 'tally-app', modules: [live, tally] }), {
      ...denyOver('x'),
      id: 'tally.noUserOver.x',
      module: 'tally',
    });
    const runtime = await startTestRuntime(app, { tenants: ['acme'], operators: true });
    started.push(runtime);
    const text = await subscribedOverY(runtime, 'tally.feed', {}, () =>
      unwrapped(callerOf(runtime)('tally.note.create', { owner: 'bea' }, bea, 'y')),
    );
    expect(text).toContain('"may":true');
  });
});

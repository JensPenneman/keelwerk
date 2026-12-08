import { readdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineApp } from '@keelwerk/core';
import {
  clientAddresses,
  createLocalClient,
  durablePgliteFactory,
  startTestRuntime,
  type TestRuntime,
  testOperator,
} from '@keelwerk/testing';
import { afterEach, expect, test } from 'vitest';
import { migration } from '../migrations/own/0004-passkey-links.ts';
import { auth } from '../src/module.generated.ts';
import { ada, asBearer, type Requester } from './support/auth-calls.ts';
import { handClock } from './support/boot-auth.ts';
import { passkeyAnswer, passkeySignIn } from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

const app = defineApp({ id: 'auth', modules: [auth] as const });
const schema = 'auth';
const tables = ['auth__credential', 'auth__ceremony', 'auth__session', 'auth__reset_token'];

const directories: string[] = [];
const running: TestRuntime<typeof app>[] = [];
afterEach(async () => {
  for (const runtime of running.splice(0)) await runtime.stop();
  for (const directory of directories.splice(0)) {
    await rm(directory, { recursive: true, force: true });
  }
});

type Row = Record<string, unknown>;
type Join = { backendId: string; tenants: { acme: string } };

test('the file of 0004 only adds, and no contract file stands beside it', () => {
  const ops = new Set(migration.steps.map((step) => step.op));
  expect([...ops].sort()).toEqual(['addColumn', 'addForeignKey', 'createTable']);
  const names = readdirSync(new URL('../migrations/own/', import.meta.url));
  expect(names.filter((name) => name.includes('contract'))).toEqual([]);
});

test('a database at the base schema with rows takes 0004 at boot and keeps every value', {
  timeout: 120_000,
}, async () => {
  const root = await mkdtemp(join(tmpdir(), 'kw-migration-'));
  directories.push(root);
  const external = () => ({
    factory: durablePgliteFactory({ dataDirOf: (placement) => join(root, placement.id) }),
    url: 'pglite',
  });
  const nextAddress = clientAddresses();
  const start = async (existing?: Join) => {
    const runtime = await startTestRuntime(app, {
      adapter: 'memory',
      operators: true,
      tenants: ['acme'],
      clock: handClock(),
      workers: true,
      external: external(),
      ...(existing === undefined ? {} : { join: existing }),
    });
    running.push(runtime);
    const request = (name: string, input: unknown, headers: Record<string, string> = {}) =>
      runtime.invoker.invoke({
        action: name,
        input,
        carrier: {
          transport: 'test',
          headers: { 'x-tenant': runtime.tenants.acme.id, ...headers },
          connection: {
            id: 'c1',
            listener: 'http',
            remote: { address: nextAddress(), port: 40000 },
            local: { address: '127.0.0.1', port: 8080 },
          },
        },
        requestId: crypto.randomUUID(),
        signal: new AbortController().signal,
      });
    const owner = runtime.adapter as unknown as {
      asOwner<T>(
        fn: (database: { query(sql: string): Promise<{ rows: Row[] }> }) => Promise<T>,
      ): Promise<T>;
    };
    const sql = (text: string) =>
      owner.asOwner(async (database) => (await database.query(text)).rows);
    return { runtime, request: request as Requester['request'], sql };
  };
  const rowsOf = async (sql: (text: string) => Promise<Row[]>) =>
    Object.fromEntries(
      await Promise.all(
        tables.map(async (table) => [
          table,
          await sql(`select * from "${schema}"."${table}" order by id`),
        ]),
      ),
    ) as Record<string, Row[]>;
  const ok = async (done: ReturnType<Requester['request']>) => {
    const outcome = await done;
    if (!outcome.ok) throw outcome.error;
    return outcome.value as Record<string, unknown>;
  };

  // The first boot writes a password credential, a session, a passkey with its ceremony and a reset token.
  const first = await start();
  const operator = createLocalClient(first.runtime, { principal: testOperator(), tenant: 'acme' });
  const configured = await operator.attempt('auth.setRelyingParty', {
    rpId: 'acme.example',
    name: 'The acme tenant',
    origins: ['https://acme.example'],
  });
  if (!configured.ok) throw configured.error;
  await ok(first.request('auth.signUp', ada));
  const session = await ok(first.request('auth.login', ada));
  const headers = asBearer(String(session.sessionToken));
  const device = softAuthenticator('Ed25519');
  const started = await ok(
    first.request(
      'auth.startPasskeyRegistration',
      { handleNonce: Buffer.alloc(32, 7).toString('base64url') },
      headers,
    ),
  );
  await ok(
    first.request(
      'auth.finishPasskeyRegistration',
      {
        ceremonyId: started.ceremonyId,
        credential: device.create(started.options, { origin: 'https://acme.example' }),
      },
      headers,
    ),
  );
  const reset = await operator.attempt('auth.issueResetLink', { identifier: ada.identifier });
  if (!reset.ok) throw reset.error;

  // The database goes back to the base schema, rows and all: 0004's table, columns and record are removed.
  const snake = (name: string): string => name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
  const added = migration.steps.flatMap((step) =>
    step.op === 'addColumn'
      ? [{ table: `auth__${snake(step.entity.slice('auth.'.length))}`, column: step.column.name }]
      : [],
  );
  const linkTable = migration.steps.find((step) => step.op === 'createTable');
  if (linkTable?.op !== 'createTable') throw new Error('0004 creates no table');
  await first.sql(`drop table "${schema}"."${linkTable.table.name}" cascade`);
  for (const { table, column } of added) {
    await first.sql(`alter table "${schema}"."${table}" drop column "${column}"`);
  }
  await first.sql(
    `delete from "${schema}"."kw_migrations" where track = 'auth' and id = '${migration.id}'`,
  );
  const before = await rowsOf(first.sql);
  expect(before.auth__credential?.length).toBeGreaterThan(1);
  expect(before.auth__ceremony?.length).toBeGreaterThan(0);
  expect(before.auth__reset_token?.length).toBeGreaterThan(0);
  const joined: Join = {
    backendId: first.runtime.backendId,
    tenants: { acme: first.runtime.tenants.acme.id },
  };
  await first.runtime.stop();

  // The second boot applies the pending file.
  const second = await start(joined);
  expect(
    await second.sql(
      `select id from "${schema}"."kw_migrations" where track = 'auth' and id = '${migration.id}'`,
    ),
  ).toHaveLength(1);
  const after = await rowsOf(second.sql);
  for (const table of tables) {
    expect(after[table]?.length, table).toBe(before[table]?.length);
    for (const [index, row] of (before[table] ?? []).entries()) {
      const now = after[table]?.[index] ?? {};
      const kept = Object.fromEntries(Object.keys(row).map((column) => [column, now[column]]));
      expect(kept, table).toEqual(row);
    }
  }
  for (const { table, column } of added) {
    for (const row of after[table] ?? []) expect(row[column], `${table}.${column}`).toBeNull();
  }
  expect(
    await second.sql(`select count(*)::int as n from "${schema}"."${linkTable.table.name}"`),
  ).toEqual([{ n: 0 }]);

  // The old rows still work: the password logs in, and the passkey signs in.
  await ok(second.request('auth.login', ada));
  const signedIn = passkeyAnswer(await passkeySignIn({ request: second.request }, device));
  expect(signedIn.sessionToken).toMatch(/^pss_/);
});

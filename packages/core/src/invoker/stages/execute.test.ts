import { beforeEach, describe, expect, test, vi } from 'vitest';
import { accounts } from '../../../test/fixtures/modules/accounts/src/module.generated.ts';
import { auth } from '../../../test/fixtures/modules/auth/src/module.generated.ts';
import { fixedKeys } from '../../../test/invoker/fixed-keys.ts';
import { actionOf, user } from '../../../test/invoker/invoker-kit.ts';
import { defineApp } from '../../dsl/define-app.ts';
import { field } from '../../fields/field.ts';
import { shape } from '../../fields/shape.ts';
import { withheldMember } from '../../fields/withheld-member.ts';
import type { GeneratedReadInput } from '../../generated-actions/generated-read-input.ts';
import { readSinceToken } from '../../generated-actions/read-since-token.ts';
import { runGeneratedRead } from '../../generated-actions/run-generated-read.ts';
import type { QueryStateEncoder } from '../../interpreter/query-state-encoder.ts';
import type { Scope } from '../../storage/scope.ts';
import { stateTokenKey } from '../../tokens/state-token-key.ts';
import type { InvokerEnv } from '../invoker-env.ts';
import type { ScopeTarget } from '../scope-target.ts';
import type { SessionDetails } from '../session-details.ts';
import { execute } from './execute.ts';

const reads = vi.hoisted(() => ({ encoders: [] as QueryStateEncoder[] }));
vi.mock('../../interpreter/run-read.ts', () => ({
  runRead: (input: { queryState: QueryStateEncoder }) => {
    reads.encoders.push(input.queryState);
    return Promise.resolve({ output: null });
  },
}));

vi.mock('../../generated-actions/run-generated-read.ts', () => ({
  runGeneratedRead: vi.fn(() => Promise.resolve({})),
}));

const { registry } = defineApp({ id: 'portal', modules: [accounts, auth] });
const tenant: Scope = { level: 'tenant', backendId: 'b1', tenantId: 't1' };
const backend: Scope = { level: 'backend', backendId: 'b1' };
const keys = fixedKeys();
const target = { scope: tenant, namespace: 'ns', handle: {} } as unknown as ScopeTarget;

describe('execute, a custom query', () => {
  test("seals the token of a backend entity it loaded with the backend's key, so that entity's changes accepts it", async () => {
    const env = {
      options: { keys, clock: {} },
      appOf: () => ({ registry, configShapes: new Map() }),
      rulesOf: () => [],
    } as unknown as InvokerEnv;
    const principal = user('ada');
    const details = {
      resolved: { app: 'portal', target, backendTarget: null, backendConfig: undefined },
    } as unknown as SessionDetails;
    await execute(env, {
      action: actionOf('accounts.mine', { kind: 'query' }),
      value: {},
      invocation: { signal: new AbortController().signal, carrier: { transport: 'test' } },
      session: { principal },
      details,
      span: {},
      log: {},
    } as never);
    const [encode] = reads.encoders;
    const source = { entity: 'accounts.profile', filter: undefined, sort: [] } as const;
    const token = encode?.(5n, backend, source) ?? '';
    const input = {
      entry: registry.entities.get('accounts.profile'),
      scope: backend,
      tokens: {
        registry,
        rules: [],
        principal,
        epoch: 0,
        sealKey: await stateTokenKey(keys, backend),
      },
      head: 100n,
    } as unknown as GeneratedReadInput;
    expect(readSinceToken(input, token, { query: { filter: undefined, sort: [] } })).toEqual({
      ok: true,
      position: 5n,
    });
  });
});

describe('execute, a configSet', () => {
  const secret = 'made-up-secret-value';
  const commandId = '0190a2b3-c4d5-7e6f-8a9b-0c1d2e3f4a5b';
  const calls: string[] = [];
  const put = vi.fn((_change: unknown) => {
    calls.push('put');
    return Promise.resolve();
  });
  const commands = vi.fn((_run: unknown) => {
    calls.push('commands');
    return Promise.resolve({ output: {} });
  });
  const read = vi.fn((_id: string) =>
    Promise.resolve(undefined as { expiresAt: Temporal.Instant } | undefined),
  );
  const now = Temporal.Instant.from('2026-01-01T00:00:00Z');
  const configShape = shape({
    apiKey: field.secret().optional(),
    region: field.string().optional(),
    owner: field.string().personal().optional(),
  });
  const opened: unknown[][] = [];
  const adapter = {
    unit: (ns: unknown, scope: unknown, fn: (unit: unknown) => unknown, options?: unknown) => {
      opened.push([ns, scope, options]);
      return Promise.resolve(fn({ receipts: { get: read } }));
    },
  };
  const configTarget = {
    scope: tenant,
    namespace: 'ns-acme-41',
    handle: { adapter },
  } as unknown as ScopeTarget;
  const details = {
    resolved: {
      app: 'portal',
      target: configTarget,
      backendTarget: null,
      backendConfig: undefined,
    },
  } as unknown as SessionDetails;
  const principal = user('ada');

  beforeEach(() => {
    calls.length = 0;
    opened.length = 0;
    put.mockClear();
    put.mockImplementation(() => {
      calls.push('put');
      return Promise.resolve();
    });
    commands.mockClear();
    read.mockReset();
    read.mockResolvedValue(undefined);
  });

  function run(over: { id?: string | undefined; port?: boolean; job?: boolean } = {}) {
    const id = 'id' in over ? over.id : commandId;
    const env = {
      options: {
        keys,
        clock: { now: () => now },
        commands,
        ...(over.port === false ? {} : { tenantConfigs: { put } }),
      },
      appOf: () => ({ registry, configShapes: new Map([['mail', configShape]]) }),
      rulesOf: () => [],
    } as unknown as InvokerEnv;
    return execute(env, {
      action: actionOf('mail.config.set', {
        kind: 'command',
        module: 'mail',
        generated: 'configSet',
      } as never),
      value: { values: { apiKey: secret, region: 'eu' } },
      invocation: {
        signal: new AbortController().signal,
        requestId: 'req-1',
        carrier: over.job === true ? { transport: 'job', job: {} } : { transport: 'test' },
        ...(id === undefined ? {} : { commandId: id }),
      },
      session: { principal },
      details,
      span: {},
      log: {},
    } as never);
  }

  const handed = () => commands.mock.calls[0]?.[0] as Record<string, unknown>;

  test('a configSet stores through the port before the command runs', async () => {
    await run();
    expect(calls).toEqual(['put', 'commands']);
    expect(put).toHaveBeenCalledWith({
      backendId: 'b1',
      tenantId: 't1',
      module: 'mail',
      shape: configShape,
      values: { apiKey: secret, region: 'eu' },
      commandId,
      provenance: { actor: principal, requestId: 'req-1', causationId: commandId },
    });
    expect(handed()).toMatchObject({ configStored: true });
    expect(handed()).not.toHaveProperty('replayOnly');
  });

  test('a configSet without a port is unavailable', async () => {
    await expect(run({ port: false })).rejects.toMatchObject({
      kind: 'unavailable',
      message: 'No control store holds tenant configuration in this process.',
    });
    expect(commands).not.toHaveBeenCalled();
  });

  test('a refusal of the port runs no command', async () => {
    put.mockRejectedValueOnce(new Error('refused'));
    await expect(run()).rejects.toThrow('refused');
    expect(commands).not.toHaveBeenCalled();
  });

  test('a configSet whose command id is no opaque id is refused before the put', async () => {
    await expect(run({ id: 'ada@example.com' })).rejects.toMatchObject({ kind: 'validation' });
    expect(read).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
    expect(commands).not.toHaveBeenCalled();
  });

  test("a job's command id is not checked", async () => {
    await run({ id: 'kernel-made-id', job: true });
    expect(calls).toEqual(['put', 'commands']);
  });

  test('the put carries no causation id without a command id', async () => {
    await run({ id: undefined });
    expect(put.mock.calls[0]?.[0]).toMatchObject({
      provenance: { actor: principal, requestId: 'req-1' },
    });
    expect(put.mock.calls[0]?.[0]).not.toHaveProperty('commandId');
    expect(put.mock.calls[0]?.[0]).not.toHaveProperty('provenance.causationId');
  });

  test('a live receipt of the command id skips the put and runs the command with replayOnly', async () => {
    read.mockResolvedValue({ expiresAt: now.add({ seconds: 1 }) });
    await run();
    expect(read).toHaveBeenCalledWith(commandId);
    expect(put).not.toHaveBeenCalled();
    expect(handed()).toMatchObject({ configStored: true, replayOnly: true });
  });

  test("the receipt is read in the target's namespace and tenant scope, in a read-only unit", async () => {
    await run();
    expect(opened).toEqual([['ns-acme-41', tenant, { readOnly: true }]]);
  });

  test('no receipt: put, then the command without replayOnly', async () => {
    await run();
    expect(read).toHaveBeenCalledWith(commandId);
    expect(calls).toEqual(['put', 'commands']);
    expect(handed()).not.toHaveProperty('replayOnly');
  });

  test('an expired receipt counts as none', async () => {
    read.mockResolvedValue({ expiresAt: now });
    await run();
    expect(calls).toEqual(['put', 'commands']);
    expect(handed()).not.toHaveProperty('replayOnly');
  });

  test('without a command id no receipt is read', async () => {
    await run({ id: undefined });
    expect(read).not.toHaveBeenCalled();
    expect(calls).toEqual(['put', 'commands']);
  });

  test('the run of a configSet carries a mask that withholds its secret member and keeps the others', async () => {
    await run();
    const mask = handed().fingerprintMask as (input: unknown) => unknown;
    const masked = mask({ values: { apiKey: secret, region: 'eu', owner: 'Ada' } });
    expect(masked).toEqual({ values: { apiKey: withheldMember, region: 'eu', owner: 'Ada' } });
    expect(JSON.stringify(masked)).not.toContain(secret);
  });

  test('another command carries none of the marks and reads no receipt', async () => {
    const env = {
      options: { keys, clock: { now: () => now }, commands, tenantConfigs: { put } },
      appOf: () => ({ registry, configShapes: new Map() }),
      rulesOf: () => [],
    } as unknown as InvokerEnv;
    await execute(env, {
      action: actionOf('mail.send', { kind: 'command', module: 'mail' }),
      value: {},
      invocation: {
        signal: new AbortController().signal,
        requestId: 'r',
        carrier: { transport: 'test' },
      },
      session: { principal },
      details,
      span: {},
      log: {},
    } as never);
    expect(handed()).not.toHaveProperty('configStored');
    expect(handed()).not.toHaveProperty('fingerprintMask');
    expect(read).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
  });
});

describe('execute, a generated read', () => {
  test('hands the module configuration of the backend to the read', async () => {
    const env = {
      options: { keys, clock: {} },
      appOf: () => ({
        registry,
        configShapes: new Map([['mail', shape({ region: field.string().default('eu') })]]),
      }),
      rulesOf: () => [],
    } as unknown as InvokerEnv;
    await execute(env, {
      action: actionOf('mail.config.get', {
        kind: 'query',
        module: 'mail',
        generated: 'configGet',
      } as never),
      value: {},
      invocation: { signal: new AbortController().signal, carrier: { transport: 'test' } },
      session: { principal: user('ada') },
      details: {
        resolved: {
          app: 'portal',
          target,
          backendTarget: null,
          backendConfig: { mail: { region: 'us' } },
        },
      },
      span: {},
      log: {},
    } as never);
    const [call] = vi.mocked(runGeneratedRead).mock.calls.at(-1) ?? [];
    expect(call?.config?.('mail')).toEqual({ region: 'us' });
  });
});

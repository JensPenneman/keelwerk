import { beforeEach, describe, expect, test, vi } from 'vitest';
import { errors } from '../errors/errors.ts';
import { field } from '../fields/field.ts';
import { shape } from '../fields/shape.ts';
import type { TenantConfigChange } from '../invoker/control-tenant-configs.ts';
import type { ControlProvenance } from '../principals/control-provenance.ts';
import type { StorageRow } from '../storage/storage-row.ts';
import type { ControlStore } from './control-store.ts';
import { createControlTenantConfigs } from './create-control-tenant-configs.ts';
import { tenantConfigCommandId } from './tenant-config-command-id.ts';
import { tenantConfigSlotOf } from './tenant-config-slot-of.ts';

type Decide = (ctx: unknown) => Generator<unknown, { events: unknown[] }>;
interface Run {
  name: string;
  decide: Decide;
  provenance: unknown;
  options: { commandId?: string; fingerprintInput?: unknown };
}

const seam = vi.hoisted(() => ({
  rows: {} as Record<string, StorageRow[]>,
  asked: [] as { ref: string; where: unknown }[],
  runs: [] as unknown[],
  failure: undefined as unknown,
}));
vi.mock('./find-control-rows.ts', () => ({
  findControlRows: (_store: unknown, ref: string, where: unknown) => {
    seam.asked.push({ ref, where });
    return Promise.resolve(seam.rows[ref] ?? []);
  },
}));
vi.mock('./run-control-command.ts', () => ({
  runControlCommand: (
    _store: unknown,
    name: string,
    decide: unknown,
    provenance: unknown,
    options: unknown,
  ) => {
    seam.runs.push({ name, decide, provenance, options });
    return seam.failure === undefined ? Promise.resolve() : Promise.reject(seam.failure);
  },
}));

const plain = 'hunter2-plain-secret';
const configShape = shape({
  region: field.string(),
  plan: field.string(),
  apiKey: field.secret().optional(),
});
const provenance = { requestId: 'r1' } as unknown as ControlProvenance;
const derive = vi.fn((_scope: unknown, _info: string, _length: number) =>
  Promise.resolve(new Uint8Array(32).fill(7)),
);
const store = { keys: { derive } } as unknown as ControlStore;
const changed = vi.fn();
const configs = createControlTenantConfigs(store, changed);

const change = (over: Partial<TenantConfigChange> = {}): TenantConfigChange => ({
  backendId: 'b1',
  tenantId: 't1',
  module: 'mail',
  shape: configShape,
  values: { region: 'eu', plan: 'pro' },
  provenance,
  ...over,
});
const row = (version: number, values: Record<string, unknown>): StorageRow =>
  ({ id: 'tcfg-1', version, values }) as unknown as StorageRow;
const lastRun = (): Run => seam.runs.at(-1) as Run;

/** A generator that ends at once with `value`, as a load or an id does in a hand-made ctx. */
const immediately = <T>(value: T) => ({
  [Symbol.iterator]: () => ({ next: () => ({ done: true as const, value }) }),
});

/** Drives the recorded decide with a hand-made ctx whose load answers `current`. */
function drive(current: StorageRow | undefined): { op: string; arg: Record<string, unknown> }[] {
  const drafts: { op: string; arg: Record<string, unknown> }[] = [];
  const ctx = {
    load: {
      core: {
        tenantConfig: {
          one: () => immediately(current),
        },
      },
    },
    newId: () => immediately('tcfg-new'),
    write: {
      core: {
        tenantConfig: {
          create: (arg: Record<string, unknown>) => {
            drafts.push({ op: 'create', arg });
            return 'create-draft';
          },
          update: (_row: unknown, arg: Record<string, unknown>) => {
            drafts.push({ op: 'update', arg });
            return 'update-draft';
          },
        },
      },
    },
  };
  const iterator = lastRun().decide(ctx);
  let step = iterator.next();
  while (!step.done) step = iterator.next();
  return drafts;
}
const refusal = (run: Promise<void>) =>
  run.then(
    () => undefined,
    (error: unknown) => error,
  );

beforeEach(() => {
  seam.rows = {};
  seam.asked = [];
  seam.runs = [];
  seam.failure = undefined;
  derive.mockClear();
  changed.mockClear();
});

describe('createControlTenantConfigs, the refusals before any read', () => {
  const touched = new Proxy({} as ControlStore, {
    get: () => {
      throw new Error('the store was touched');
    },
  });
  const untouched = createControlTenantConfigs(touched, changed);

  test('refuses the core module', async () => {
    await expect(untouched.put(change({ module: 'core' }))).rejects.toMatchObject({
      kind: 'validation',
      message: 'The configuration of "core" is not tenant-editable.',
    });
  });

  test('refuses a member the shape does not declare', async () => {
    await expect(untouched.put(change({ values: { colour: 'red' } }))).rejects.toMatchObject({
      kind: 'validation',
      message: 'The configuration of "mail" has no member "colour".',
      issues: [{ path: ['mail', 'colour'], message: 'Not a member of the configuration.' }],
    });
  });

  test('refuses a secret held where the kernel does not seal it', async () => {
    const nested = shape({ keys: field.list(field.secret()).optional() });
    await expect(untouched.put(change({ shape: nested, values: {} }))).rejects.toMatchObject({
      kind: 'validation',
      issues: [{ path: ['mail', 'keys'] }],
    });
  });

  test('refuses a secret that is not a text', async () => {
    await expect(untouched.put(change({ values: { apiKey: 5 } }))).rejects.toMatchObject({
      kind: 'validation',
      message: "mail.apiKey takes the secret's value.",
      issues: [{ path: ['mail', 'apiKey'], message: 'Expected the plain value of a secret.' }],
    });
  });
});

describe('createControlTenantConfigs, check, seal, store', () => {
  test('stores only the members the tenant set, secrets as tenant texts', async () => {
    await configs.put(change({ values: { plan: 'pro', apiKey: plain, region: 'eu' } }));
    const [draft] = drive(undefined);
    expect(draft).toMatchObject({
      op: 'create',
      arg: {
        id: 'tcfg-new',
        slot: tenantConfigSlotOf('mail', 'b1', 't1'),
        module: 'mail',
        backendId: 'b1',
        tenantId: 't1',
      },
    });
    const stored = draft?.arg.values as Record<string, string>;
    expect(Object.keys(stored).sort()).toEqual(['apiKey', 'plan', 'region']);
    expect(stored.apiKey).toMatch(/^kwc1\.b1\.t1\.mail\.apiKey\.1\./);
    expect(JSON.stringify([seam.runs, drive(undefined)])).not.toContain(plain);
    expect(derive).toHaveBeenCalledWith(
      { level: 'tenant', backendId: 'b1', tenantId: 't1' },
      'keelwerk/config-secret/1',
      32,
    );
  });

  test('refuses merged values the shape rejects, naming module and member', async () => {
    const refused = await refusal(configs.put(change({ values: { region: 'eu' } })));
    expect(refused).toMatchObject({
      kind: 'validation',
      message: 'The configuration of "mail" is not valid.',
      issues: [expect.objectContaining({ path: ['mail', 'plan'] })],
    });
  });

  test('the merge reads backend values, then the current row, then the given values', async () => {
    // Required members come from the backend row.
    seam.rows['core.backend'] = [{ config: { mail: { region: 'us', plan: 'free' } } } as never];
    await configs.put(change({ values: { apiKey: 'k' } }));
    expect(seam.asked).toEqual([
      { ref: 'core.backend', where: { id: 'b1' } },
      { ref: 'core.tenantConfig', where: { slot: tenantConfigSlotOf('mail', 'b1', 't1') } },
    ]);
    // The current row supplies a member the backend lacks.
    seam.rows['core.backend'] = [{ config: { mail: { region: 'us' } } } as never];
    seam.rows['core.tenantConfig'] = [row(1, { plan: 'pro' })];
    await expect(configs.put(change({ values: { region: 'eu' } }))).resolves.toBeUndefined();
    // Another module's backend values are not merged.
    seam.rows['core.backend'] = [{ config: { other: { plan: 'pro' } } } as never];
    seam.rows['core.tenantConfig'] = [];
    await expect(configs.put(change({ values: { region: 'eu' } }))).rejects.toMatchObject({
      kind: 'validation',
    });
  });

  test('the current row overrides the backend and the given values override the current row', async () => {
    const strict = shape({ plan: field.string({ maxLength: 3 }) });
    seam.rows['core.backend'] = [{ config: { mail: { plan: 'toolong' } } } as never];
    seam.rows['core.tenantConfig'] = [row(1, { plan: 'abc' })];
    await expect(configs.put(change({ shape: strict, values: {} }))).resolves.toBeUndefined();
    seam.rows['core.tenantConfig'] = [row(1, { plan: 'toolong' })];
    await expect(
      configs.put(change({ shape: strict, values: { plan: 'abc' } })),
    ).resolves.toBeUndefined();
    await expect(configs.put(change({ shape: strict, values: {} }))).rejects.toMatchObject({
      kind: 'validation',
    });
  });

  test('nothing is sealed when a check refuses', async () => {
    await refusal(configs.put(change({ values: { apiKey: plain } })));
    await refusal(configs.put(change({ values: { apiKey: plain, colour: 'red' } })));
    expect(derive).not.toHaveBeenCalled();
    expect(seam.runs).toEqual([]);
  });

  test('an update keeps the members the tenant did not set and replaces the ones it set', async () => {
    seam.rows['core.tenantConfig'] = [row(3, { region: 'us', plan: 'free' })];
    await configs.put(change({ values: { region: 'eu' } }));
    expect(drive(row(3, { region: 'us', plan: 'free' }))).toEqual([
      { op: 'update', arg: { values: { region: 'eu', plan: 'free' } } },
    ]);
  });

  test('a row whose version is not the one the read answered is conflict', async () => {
    seam.rows['core.tenantConfig'] = [row(3, { region: 'us', plan: 'free' })];
    await configs.put(change());
    expect(() => drive(row(4, { region: 'us', plan: 'free' }))).toThrow(
      expect.objectContaining({
        kind: 'conflict',
        message: 'The configuration of "mail" changed meanwhile; read it again.',
      }),
    );
  });

  test('a row that appeared after a read of none is conflict, and one that vanished too', async () => {
    await configs.put(change());
    expect(() => drive(row(1, {}))).toThrow(expect.objectContaining({ kind: 'conflict' }));
    seam.rows['core.tenantConfig'] = [row(1, { region: 'us', plan: 'free' })];
    await configs.put(change());
    expect(() => drive(undefined)).toThrow(expect.objectContaining({ kind: 'conflict' }));
  });

  test('changed runs after a stored change and not after a refusal', async () => {
    await configs.put(change());
    expect(changed).toHaveBeenCalledTimes(1);
    seam.failure = errors.conflict('meanwhile');
    await refusal(configs.put(change()));
    await refusal(configs.put(change({ values: { colour: 'red' } })));
    expect(changed).toHaveBeenCalledTimes(1);
  });
});

describe('createControlTenantConfigs, the control command', () => {
  test('the control step runs under tenantConfigCommandId(tenant, command id) and the caller as provenance', async () => {
    await configs.put(change({ commandId: 'c1' }));
    expect(lastRun().name).toBe('tenantConfig.put');
    expect(lastRun().provenance).toBe(provenance);
    expect(lastRun().options.commandId).toBe(tenantConfigCommandId('t1', 'c1'));
    expect(lastRun().options.commandId).not.toBe('c1');
  });

  test('two tenants with one command id get two control ids', async () => {
    await configs.put(change({ commandId: 'c1' }));
    const first = lastRun().options.commandId;
    await configs.put(change({ tenantId: 't2', commandId: 'c1' }));
    expect(lastRun().options.commandId).not.toBe(first);
  });

  test('without a command id no command id is passed', async () => {
    await configs.put(change());
    expect(lastRun().options).not.toHaveProperty('commandId');
  });

  test('the fingerprint input names the module and withholds each secret value, never a sealed text', async () => {
    seam.rows['core.backend'] = [{ config: { mail: { region: 'us' } } } as never];
    await configs.put(change({ values: { plan: 'pro', apiKey: plain } }));
    expect(lastRun().options.fingerprintInput).toEqual({
      module: 'mail',
      values: { plan: 'pro', apiKey: 'kw:withheld' },
    });
    expect(JSON.stringify(lastRun().options)).not.toContain('kwc1');
  });
});

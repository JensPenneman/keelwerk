import type { DataAdapter, DataAdapterFactory, UnitOptions } from '@keelwerk/core';
import { memoryAdapter } from '@keelwerk/data';
import { describe, expect, test } from 'vitest';
import { caller, value } from './support/generated-kit.ts';
import { boot, deploymentOf } from './support/runtime-kit.ts';

/** A memory adapter whose units note the isolation each one asks for. */
function recordingFactory(asked: (string | undefined)[]): DataAdapterFactory {
  const inner = memoryAdapter();
  return {
    ...inner,
    create: (placement, env) => {
      const held = inner.create(placement, env);
      return new Proxy(held, {
        get: (target, name) => {
          if (name === 'unit') {
            return (
              ...args: Parameters<DataAdapter['unit']> extends [infer N, infer S, infer F, unknown?]
                ? [N, S, F, UnitOptions?]
                : never
            ) => {
              asked.push(args[3]?.isolation);
              return target.unit(...args);
            };
          }
          const member: unknown = Reflect.get(target, name, target);
          return typeof member === 'function' ? member.bind(target) : member;
        },
      });
    },
  };
}

describe('the isolation a command opens its unit with (7.3, 6.7)', () => {
  test('a generated set with ifInState opens serializable, and create and set without it open none', async () => {
    const asked: (string | undefined)[] = [];
    const runtime = await boot(deploymentOf('memory', { factory: recordingFactory(asked) }));
    const backend = await runtime.control.createBackend({
      name: 'library',
      app: 'library',
      placement: 'main',
    });
    const tenant = await runtime.control.createTenant({ backendId: backend.id, name: 'acme' });
    const call = caller(runtime, tenant);
    await value(call('library.book.create', { title: 'A', isbn: 'a', addedBy: 'ada' }));
    expect(asked.filter((level) => level !== undefined)).toEqual([]);

    const { state } = await value<{ state: string }>(call('library.book.get', { ids: [] }));
    await value(call('library.book.set', { create: [{ title: 'B', isbn: 'b', addedBy: 'ada' }] }));
    expect(asked.filter((level) => level !== undefined)).toEqual([]);

    const fresh = await value<{ state: string }>(call('library.book.get', { ids: [] }));
    expect(fresh.state).not.toBe(state);
    await value(
      call('library.book.set', {
        ifInState: fresh.state,
        create: [{ title: 'C', isbn: 'c', addedBy: 'ada' }],
      }),
    );
    expect(asked.filter((level) => level !== undefined)).toEqual(['serializable']);
  });
});

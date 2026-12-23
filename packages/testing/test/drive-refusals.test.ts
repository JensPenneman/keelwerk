import { describe, expect, test } from 'vitest';
import { drive } from '../src/drive/drive.ts';
import type { EntityLoadMatchers } from '../src/drive/entity-load-matchers.ts';
import { load } from '../src/drive/load.ts';
import { conformanceApp } from '../src/fixtures/index.ts';
import { withCommand } from './kernel/support/command-kit.ts';
import { loanLoad } from './kernel/support/loan-load.ts';

interface WritingContext {
  readonly write: {
    readonly library: { readonly book: { create(values: Record<string, unknown>): unknown } };
  };
}

const library = load.library as { readonly book: EntityLoadMatchers };
const input = { title: 'Dune', isbn: '978-0441172719' };

/** Drives `ref` with one expected request that is never made, and answers the failure. */
const pending = (app: typeof conformanceApp, ref: string) => {
  const run = drive(app, ref, { input });
  run.expect(library.book.count()).answer(0);
  return run.returns({});
};

describe('drive: a refusal of the drive itself, with a request still expected', () => {
  test('a part that is no command names that, then the requests never made', async () => {
    await expect(pending(conformanceApp, 'library.findByIsbn')).rejects.toThrow(
      /core\.validation: "library\.findByIsbn" is not a command.*never made/s,
    );
  });

  test('a generated set names that, then the requests never made', async () => {
    await expect(pending(conformanceApp, 'library.book.set')).rejects.toThrow(
      /core\.not_implemented: "library\.book\.set" is a generated set.*never made/s,
    );
  });

  test('an entity command without its target names that, then the requests never made', async () => {
    await expect(pending(conformanceApp, 'library.book.update')).rejects.toThrow(
      /core\.validation: "library\.book\.update" is an entity command: pass the target row\..*never made/s,
    );
  });

  test('a create without an id names that, then the requests never made', async () => {
    const minting = withCommand(
      'mints',
      (_input: unknown, ctx: WritingContext) => ({
        events: [ctx.write.library.book.create({ title: 'Dune', isbn: 'i-1', addedBy: 'ada' })],
      }),
      'library.addBook',
    );
    await expect(
      pending({ ...conformanceApp, registry: minting.registry }, minting.ref),
    ).rejects.toThrow(
      /core\.request_not_allowed: newId is not allowed here: a create of library\.book without an id.*never made/s,
    );
  });

  test('a load outside the visible modules names that, then the requests never made', async () => {
    const reading = withCommand('reads', () => loanLoad, 'library.addBook');
    await expect(
      pending({ ...conformanceApp, registry: reading.registry }, reading.ref),
    ).rejects.toThrow(/core\.request_not_allowed: .*may not load "loans\.loan".*never made/s);
  });
});

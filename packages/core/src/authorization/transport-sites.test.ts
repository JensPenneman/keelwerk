import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

const sourceDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** The three public leaves that select rules; every other site calls them. */
const leaves = ['compilePlan', 'evaluateGate', 'createAbility'] as const;

/** The files that call a leaf, relative to `src/`: a new site has to be named here and in the design. */
const sites = [
  'authorization/create-ability.ts',
  'effects/authorize-invoke.ts',
  'explain/explain-decision.ts',
  'generated-actions/generated-set.ts',
  'interpreter/answer-ask.ts',
  'interpreter/build-read-context.ts',
  'invoker/stages/authorize.ts',
  'repositories/caller-view.ts',
  'subjects/admit-erasure.ts',
  'subjects/check-erasure-grant.ts',
  'write-path/check-written-items.ts',
  'write-path/load-target.ts',
];

function sourcesUnder(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourcesUnder(path);
    return entry.name.endsWith('.ts') && !/\.test(-d)?\.ts$/.test(entry.name) ? [path] : [];
  });
}

/** The text of each call of a leaf in a file, from its name to the parenthesis that closes it. */
function callsIn(text: string, names: readonly string[] = leaves): string[] {
  const calls: string[] = [];
  for (const leaf of names) {
    for (const match of text.matchAll(new RegExp(`(?<!function )\\b${leaf}\\(`, 'g'))) {
      const start = match.index + match[0].length;
      let depth = 1;
      let end = start;
      while (depth > 0 && end < text.length) {
        const char = text[end];
        if (char === '(') depth += 1;
        if (char === ')') depth -= 1;
        end += 1;
      }
      calls.push(text.slice(start, end - 1));
    }
  }
  return calls;
}

const sources = sourcesUnder(sourceDirectory);

const calling = sources.flatMap((file) => {
  const calls = callsIn(readFileSync(file, 'utf8'));
  return calls.length === 0 ? [] : [{ file: relative(sourceDirectory, file), calls }];
});

describe('the sites where rules are selected', () => {
  test("every call that selects rules in core names the call's transport", () => {
    for (const { file, calls } of calling) {
      for (const call of calls) {
        // The leaves take the transport as an optional member (rules keep their public API), so the
        // compiler cannot find a call that omits it: only a top-level member counts here, not the word
        // inside a nested call or array.
        expect(topLevelOf(call), `${file} calls a leaf without a transport`).toMatch(
          namesTransport,
        );
      }
    }
  });

  test('the sites are the ones the design lists', () => {
    expect(calling.map((site) => site.file).sort()).toEqual([...sites].sort());
  });
});

/** The text of every object literal `where` finds in a file: from its opening brace to the closing one. */
function literalsIn(text: string, where: RegExp): string[] {
  return [...text.matchAll(where)].map((match) => {
    let start = match.index;
    if (!match[0].endsWith('{')) {
      let depth = 0;
      for (start = match.index; start > 0; start -= 1) {
        const char = text[start];
        if (char === '}') depth += 1;
        if (char === '{' && depth-- === 0) break;
      }
    } else {
      start += match[0].length - 1;
    }
    let depth = 1;
    let end = start + 1;
    while (depth > 0 && end < text.length) {
      if (text[end] === '{') depth += 1;
      if (text[end] === '}') depth -= 1;
      end += 1;
    }
    return text.slice(start, end);
  });
}

function literalsOf(where: RegExp, except: readonly string[] = []) {
  return sources.flatMap((file) => {
    const name = relative(sourceDirectory, file);
    if (except.includes(name)) return [];
    return literalsIn(readFileSync(file, 'utf8'), where).map((literal) => ({
      file: name,
      literal,
    }));
  });
}

/**
 * The code of a literal or of a call whose argument is a literal: comments removed, and what is
 * nested below the literal's own members dropped, whether in a brace pair, a call's argument list
 * or an array.
 */
function topLevelOf(text: string): string {
  const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  let depth = 0;
  let kept = '';
  for (const char of code) {
    if (char === '}' || char === ')' || char === ']') depth -= 1;
    if (depth <= 1) kept += char;
    if (char === '{' || char === '(' || char === '[') depth += 1;
  }
  return kept;
}

/** A member `transport: ...` or the shorthand `transport`, not a word in a value, a comment or a nested literal. */
const namesTransport = /(?:^|[{,])\s*transport\s*[:,}]/;
const namesTransportOrSpread = /(?:^|[{,])\s*(?:transport\s*[:,}]|\.\.\.(?:base|run|input)\b)/;

describe('the optional members that reach rule selection', () => {
  test('every literal of a state token context names the transport', () => {
    // `sealKey` or the spread of the sealing is the mark of a context; the sealing itself is a part of one.
    const contexts = literalsOf(/(?<![.\w])sealKey\s*[,:](?!\s*Uint8Array)|\.\.\.sealing\b/g, [
      'tokens/state-token-sealing.ts',
      'tokens/state-token-context.ts',
    ]);
    expect(contexts.map((site) => site.file).sort()).toEqual([
      'generated-actions/generated-set.ts',
      'generated-actions/run-generated-read.ts',
      'generated-actions/set-result-with-state.ts',
      'invoker/live-token-context-of.ts',
      'invoker/stages/execute.ts',
    ]);
    for (const { file, literal } of contexts) {
      expect(topLevelOf(literal), `${file} builds a token context without a transport`).toMatch(
        namesTransport,
      );
    }
  });

  test('every literal of a command run names the transport or spreads a run that does', () => {
    const runs = literalsOf(/: RunCommandInput = \{/g);
    expect(runs.map((site) => site.file).sort()).toEqual([
      'control/run-control-create.ts',
      'explain/dry-run.ts',
      'replay/redecide.ts',
      'replay/replay-reactions.ts',
      'write-path/create-command-runner.ts',
      'write-path/run-command.ts',
    ]);
    for (const { file, literal } of runs) {
      expect(topLevelOf(literal), `${file} builds a command run without a transport`).toMatch(
        namesTransportOrSpread,
      );
    }
  });

  test('every call of a read runner names the transport', () => {
    for (const file of sources) {
      for (const call of callsIn(readFileSync(file, 'utf8'), ['runRead', 'runGeneratedRead'])) {
        expect(
          topLevelOf(call),
          `${relative(sourceDirectory, file)} runs a read without a transport`,
        ).toMatch(namesTransport);
      }
    }
  });
});

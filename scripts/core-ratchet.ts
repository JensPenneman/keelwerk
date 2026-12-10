// The part of the core layer guard (scripts/check-core-areas.ts) that compares with a base: the layer
// file, R1 (the order is pinned) and R2 (a list line is added only with a removed one), and the reading
// of commits. The rules are described in check-core-areas.ts.
import { execFileSync } from 'node:child_process';

type Kind = 'type' | 'value';

/** What R1 and R2 read of one commit: the layer file, the list lines and the source files. */
interface State {
  readonly layers: string;
  readonly list: readonly string[];
  readonly files: readonly string[];
}

type Carries = readonly (readonly [string, string])[];

interface ListLine {
  readonly kind: Kind;
  readonly from: string;
  readonly to: string;
  readonly text: string;
}

const layerFile = 'scripts/core-layers.txt';
const listFile = 'scripts/core-back-imports.txt';
const isTestFile = (path: string): boolean => /\.(test|test-d|bench)\.ts$/.test(path);
const listLine = /^(type|value) (\S+) -> (\S+)$/;
const layerLine = /^([a-z][a-z0-9-]*): ([a-z][a-z0-9-]*(?: [a-z][a-z0-9-]*)*)$/;

/** A layer file: lines `<layer>: <area> <area> ...` and `#` comments. */
function parseLayers(text: string): {
  readonly layers: readonly string[];
  readonly order: readonly string[];
  readonly layerOf: ReadonlyMap<string, string>;
  readonly problems: readonly string[];
} {
  const layers: string[] = [];
  const order: string[] = [];
  const layerOf = new Map<string, string>();
  const problems: string[] = [];
  for (const raw of text.split('\n')) {
    if (raw === '' || raw.startsWith('#')) continue;
    const match = layerLine.exec(raw);
    if (!match) {
      problems.push(`${layerFile}: unreadable line "${raw}"`);
      continue;
    }
    const layer = match[1] ?? '';
    layers.push(layer);
    for (const area of (match[2] ?? '').split(' ')) {
      if (layerOf.has(area)) problems.push(`${layerFile}: area ${area} is listed twice`);
      else {
        layerOf.set(area, layer);
        order.push(area);
      }
    }
  }
  return { layers, order, layerOf, problems };
}

const isSubsequence = (small: readonly string[], big: readonly string[]): boolean => {
  let at = 0;
  for (const item of big) if (item === small[at]) at++;
  return at === small.length;
};

/** R1: the layers and the areas of the base keep their order and their layer; an area leaves with its last file. */
function orderRefusals(base: State, head: State): string[] {
  const refusals: string[] = [];
  const before = parseLayers(base.layers);
  const after = parseLayers(head.layers);
  if (!isSubsequence(before.layers, after.layers))
    refusals.push(
      `R1 layers renamed, removed or reordered: the base has ${before.layers.join(' ')}`,
    );
  for (const area of before.order) {
    const layer = after.layerOf.get(area);
    if (layer === undefined) {
      if (head.files.some((file) => file.startsWith(`${area}/`)))
        refusals.push(`R1 area ${area} left ${layerFile} while its folder has source files`);
    } else if (layer !== before.layerOf.get(area))
      refusals.push(`R1 area ${area} moved from layer ${before.layerOf.get(area)} to ${layer}`);
  }
  const kept = after.order.filter((area) => before.order.includes(area));
  const keptBefore = before.order.filter((area) => kept.includes(area));
  if (!isSubsequence(keptBefore, kept)) refusals.push('R1 existing areas reordered');
  return refusals;
}

const parseLine = (text: string): ListLine[] => {
  const match = listLine.exec(text);
  return match ? [{ kind: match[1] as Kind, from: match[2] ?? '', to: match[3] ?? '', text }] : [];
};

/** Maximum matching (Kuhn): for each removed line the added line paired with it, -1 when none. */
function pairLines(
  added: readonly ListLine[],
  removed: readonly ListLine[],
  fits: (added: ListLine, removed: ListLine) => boolean,
): number[] {
  const owner: number[] = removed.map(() => -1); // removed line -> the added line paired with it
  const place = (ai: number, seen: boolean[]): boolean => {
    const line = added[ai];
    for (const [ri, old] of removed.entries()) {
      if (seen[ri] || !line || !fits(line, old)) continue;
      seen[ri] = true;
      const holder = owner[ri] ?? -1;
      if (holder < 0 || place(holder, seen)) {
        owner[ri] = ai;
        return true;
      }
    }
    return false;
  };
  for (const ai of added.keys()) place(ai, []);
  return owner;
}

/**
 * The rules that need the base. R1: the layers and the areas of the base keep their order and their layer;
 * an area leaves the file only with its last source file. R2: every added line is paired one-to-one with a
 * removed line of the same kind, each side the same path, a moved file (new in the head, gone from the head,
 * same name) or a declared carry. Answers the refusals and the pairs found.
 */
function ratchet(
  base: State,
  head: State,
  carries: Carries = [],
): { readonly refusals: readonly string[]; readonly pairs: readonly string[] } {
  const refusals = orderRefusals(base, head);
  const added = head.list.filter((line) => !base.list.includes(line)).flatMap(parseLine);
  const removed = base.list.filter((line) => !head.list.includes(line)).flatMap(parseLine);
  const baseFiles = new Set(base.files);
  const headFiles = new Set(head.files);
  const carried = new Set(carries.map(([old, now]) => `${old} -> ${now}`));
  const nameOf = (path: string): string => path.split('/').pop() ?? '';
  const sideFits = (now: string, old: string): boolean =>
    now === old ||
    (!baseFiles.has(now) &&
      ((!headFiles.has(old) && nameOf(now) === nameOf(old)) || carried.has(`${old} -> ${now}`)));
  const fits = (a: ListLine, r: ListLine): boolean =>
    a.kind === r.kind && sideFits(a.from, r.from) && sideFits(a.to, r.to);
  const owner = pairLines(added, removed, fits);
  const pairs = [...owner.entries()].flatMap(([ri, ai]) =>
    ai < 0 ? [] : [`${added[ai]?.text} <- ${removed[ri]?.text}`],
  );
  for (const [ai, line] of added.entries()) {
    if (!owner.includes(ai))
      refusals.push(
        `R2 ${line.text}: a new import against the order that pairs with no removed line; move a file or change the design, never add a line`,
      );
  }
  for (const kind of ['type', 'value'] as const) {
    const count = (state: State): number =>
      state.list.filter((line) => line.startsWith(`${kind} `)).length;
    if (count(head) > count(base))
      refusals.push(`R2 ${kind} lines grew from ${count(base)} to ${count(head)}`);
  }
  return { refusals, pairs };
}

function git(root: string, ...args: string[]): string {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function gitOrUndefined(root: string, ...args: string[]): string | undefined {
  try {
    return git(root, ...args);
  } catch {
    return undefined;
  }
}

/** The committed state of a commit; undefined when it has no list of the kind format. */
function stateAt(root: string, revision: string): State | undefined {
  const layers = gitOrUndefined(root, 'show', `${revision}:${layerFile}`);
  const list = gitOrUndefined(root, 'show', `${revision}:${listFile}`);
  if (layers === undefined || list === undefined) return undefined;
  const lines = list.split('\n').filter((line) => line !== '');
  if (lines.some((line) => !listLine.test(line))) return undefined;
  const prefix = 'packages/core/src/';
  const files = git(root, 'ls-tree', '-r', '--name-only', revision, '--', 'packages/core/src')
    .split('\n')
    .filter((path) => path.startsWith(prefix) && path.endsWith('.ts') && !isTestFile(path))
    .map((path) => path.slice(prefix.length));
  return { layers, list: lines, files };
}

/** The `Core-layers-carry: <old> -> <new>` trailers of a message. */
const carriesOf = (message: string): Carries =>
  [...message.matchAll(/^Core-layers-carry: (\S+) -> (\S+)\s*$/gm)].map(
    (match) => [match[1] ?? '', match[2] ?? ''] as const,
  );

/** R1 and R2 for every commit of base..tip against its parent and for the range as a whole. */
function ratchetRange(root: string, base: string, tip: string): { out: string[]; failed: boolean } {
  const out: string[] = [];
  let failed = false;
  const step = (label: string, from: string, to: string, message: string): void => {
    const before = stateAt(root, from);
    const after = stateAt(root, to);
    if (before === undefined) {
      out.push(`${label}: base predates the kind list: not checked`);
      return;
    }
    if (after === undefined) {
      out.push(`${label}: ${layerFile} or ${listFile} is missing or has lines without a kind`);
      failed = true;
      return;
    }
    const carries = carriesOf(message);
    for (const [old, now] of carries) out.push(`${label}: carry ${old} -> ${now}`);
    const result = ratchet(before, after, carries);
    for (const pair of result.pairs) out.push(`${label}: pair ${pair}`);
    for (const refusal of result.refusals) out.push(`${label}: ${refusal}`);
    failed ||= result.refusals.length > 0;
  };
  const commits = git(root, 'rev-list', '--reverse', '--no-merges', `${base}..${tip}`)
    .split('\n')
    .filter((commit) => commit !== '');
  for (const commit of commits)
    step(commit.slice(0, 8), `${commit}^`, commit, git(root, 'log', '-n1', '--format=%B', commit));
  const range = `range ${base.slice(0, 8)}..${tip.slice(0, 8)}`;
  step(range, base, tip, git(root, 'log', '--format=%B', `${base}..${tip}`));
  return { out, failed };
}

/**
 * The ratchet mode: the base is `requested`, else the merge base of the tip and origin/main. Answers the
 * lines to print and the exit code: 0 holds, 1 refused, 2 no base while one is required or a given base
 * that is no commit.
 */
function runRatchet(
  root: string,
  requested: string | undefined,
  tip: string,
  required: boolean,
): { readonly out: readonly string[]; readonly code: number } {
  const base =
    requested === undefined || requested === ''
      ? gitOrUndefined(root, 'merge-base', tip, 'origin/main')?.trim()
      : requested;
  const resolved =
    base === undefined
      ? undefined
      : gitOrUndefined(root, 'rev-parse', '--verify', `${base}^{commit}`)?.trim();
  if (resolved === undefined) {
    const given = requested !== undefined && requested !== '';
    const notice = `core layers: no base to compare with${given ? ` (${requested} is not a commit)` : required ? ' (required)' : ''}: set KEELWERK_CORE_LAYERS_BASE or fetch origin/main`;
    return { out: [notice], code: required || given ? 2 : 0 };
  }
  const head = gitOrUndefined(root, 'rev-parse', '--verify', `${tip}^{commit}`)?.trim();
  if (head === undefined) return { out: [`core layers: the tip ${tip} is not a commit`], code: 2 };
  const { out, failed } = ratchetRange(root, resolved, head);
  return {
    out:
      out.length > 0
        ? out
        : [`core layers: no refusal in ${resolved.slice(0, 8)}..${head.slice(0, 8)}`],
    code: failed ? 1 : 0,
  };
}

export { isTestFile, layerFile, listFile, listLine, parseLayers, ratchet, runRatchet, type State };

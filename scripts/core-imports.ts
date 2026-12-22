// The import finder of the core layer guard (scripts/check-core-areas.ts): a small tokenizer, so text
// in comments, strings, template text and regular expressions is never an import. No dependency.
// It gives the same imports, kinds and lines as the TypeScript parser on every source and test file of
// packages/core/src. A kind is `type` only for `import type ...`, `export type ... from` and
// `typeof import('x')`; every other import loads the module at run time under verbatimModuleSyntax
// (an all-inline `import { type A }` too), so it is `value`.

import { posix } from 'node:path';

interface Token {
  readonly t: 'punct' | 'id' | 'str' | 'num' | 'regex' | 'tmpl';
  readonly v: string;
  readonly line: number;
  /** Template only: the text had, or opens, a `${` substitution. */
  readonly sub: boolean;
}

interface FoundImport {
  readonly specifier: string;
  readonly kind: 'type' | 'value';
  readonly line: number;
}

interface FoundProblem {
  readonly line: number;
  readonly message: string;
}

const regexAfterWord = new Set([
  'return',
  'typeof',
  'instanceof',
  'in',
  'of',
  'new',
  'delete',
  'void',
  'throw',
  'case',
  'do',
  'else',
  'yield',
  'await',
  'default',
]);
const referencePath = /^\/\/\/\s*<reference\s+path\s*=/;
const controlWords = new Set(['if', 'while', 'for', 'with']);
const noRegexAfter = new Set([')', ']', '++', '--']);
const whitespace = new Set([' ', '\t', '\r', '\f', '\v', '\uFEFF']);

/** Splits a source text into tokens; comments and whitespace are dropped. */
class Lexer {
  readonly tokens: Token[] = [];
  readonly problems: FoundProblem[] = [];
  private readonly braces: ('b' | 't')[] = []; // 'b' for a code brace, 't' for a template substitution
  private readonly text: string;
  private readonly parens: boolean[] = []; // true for the parenthesis of an if, while, for or with
  private controlClose: Token | undefined; // the `)` that closed such a parenthesis last
  private at = 0;
  private line = 1;

  constructor(text: string) {
    this.text = text;
  }

  run(): readonly Token[] {
    while (this.at < this.text.length) this.step();
    return this.tokens;
  }

  private char(offset = 0): string {
    return this.text.charAt(this.at + offset);
  }

  private push(t: Token['t'], v: string, line: number, sub = false): void {
    this.tokens.push({ t, v, line, sub });
  }

  private regexAllowed(): boolean {
    const previous = this.tokens.at(-1);
    if (previous === undefined) return true;
    if (previous.t === 'punct')
      return previous === this.controlClose || !noRegexAfter.has(previous.v);
    return previous.t === 'id' && regexAfterWord.has(previous.v) && !this.afterDot(2);
  }

  /** True when the token `back` places before the end is a `.` or `?.`: the word after it is a property name. */
  private afterDot(back: number): boolean {
    const token = this.tokens.at(-back);
    return token?.t === 'punct' && (token.v === '.' || token.v === '?.');
  }

  private step(): void {
    const c = this.char();
    const next = this.char(1);
    if (c === '\n') this.line++;
    if (c === '\n' || whitespace.has(c)) this.at++;
    else if (c === '/' && next === '/') this.skipLineComment();
    else if (c === '/' && next === '*') this.skipBlockComment();
    else if (c === '"' || c === "'") this.readString(c);
    else if (c === '`') this.openTemplate();
    else if (c === '{' || c === '}') this.readBrace();
    else if (c === '/' && this.regexAllowed()) this.readRegex();
    else if (/[A-Za-z_$]/.test(c) || c.charCodeAt(0) > 127) this.readWord(/[\w$]/, 'id', true);
    else if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(next))) this.readWord(/[\w.]/, 'num');
    else this.readPunct(c, next);
  }

  private skipLineComment(): void {
    const start = this.at;
    while (this.at < this.text.length && this.char() !== '\n') this.at++;
    if (referencePath.test(this.text.slice(start, this.at)))
      this.problems.push({
        line: this.line,
        message: 'triple-slash reference path is not allowed',
      });
  }

  private skipBlockComment(): void {
    this.at += 2;
    while (this.at < this.text.length && !(this.char() === '*' && this.char(1) === '/')) {
      if (this.char() === '\n') this.line++;
      this.at++;
    }
    this.at += 2;
  }

  private readString(quote: string): void {
    const startLine = this.line;
    let v = '';
    this.at++;
    while (this.at < this.text.length && this.char() !== quote && this.char() !== '\n') {
      const length = this.char() === '\\' ? 2 : 1; // an unterminated string stops at the line end
      v += this.text.slice(this.at, this.at + length);
      if (length === 2 && this.char(1) === '\n') this.line++;
      this.at += length;
    }
    this.at++;
    this.push('str', v, startLine);
  }

  /** Reads template text from the position after ` or }; ends at the closing ` or at a `${`. */
  private readTemplate(startLine: number, hadSub: boolean): void {
    let raw = '';
    while (this.at < this.text.length) {
      const c = this.char();
      if (c === '`') {
        this.at++;
        break;
      }
      if (c === '$' && this.char(1) === '{') {
        this.at += 2;
        this.braces.push('t');
        this.push('tmpl', raw, startLine, true);
        return;
      }
      const length = c === '\\' ? 2 : 1;
      raw += this.text.slice(this.at, this.at + length);
      if (this.text.slice(this.at, this.at + length).includes('\n')) this.line++;
      this.at += length;
    }
    this.push('tmpl', raw, startLine, hadSub);
  }

  private openTemplate(): void {
    this.at++;
    this.readTemplate(this.line, false);
  }

  private readBrace(): void {
    const c = this.char();
    this.at++;
    if (c === '{') this.braces.push('b');
    if (c === '}' && this.braces.pop() === 't') this.readTemplate(this.line, true);
    else this.push('punct', c, this.line);
  }

  private readRegex(): void {
    const startLine = this.line;
    let inClass = false;
    this.at++;
    while (this.at < this.text.length && this.char() !== '\n') {
      const d = this.char();
      this.at += d === '\\' ? 2 : 1;
      if (d === '[') inClass = true;
      else if (d === ']') inClass = false;
      else if (d === '/' && !inClass) break;
    }
    while (/[a-z]/i.test(this.char())) this.at++;
    this.push('regex', '', startLine);
  }

  private readWord(part: RegExp, t: 'id' | 'num', nonAscii = false): void {
    const start = this.at++;
    while (
      this.at < this.text.length &&
      (part.test(this.char()) || (nonAscii && this.char().charCodeAt(0) > 127))
    )
      this.at++;
    this.push(t, this.text.slice(start, this.at), this.line);
  }

  private readPunct(c: string, next: string): void {
    const pair =
      (c === '=' && next === '>') ||
      (c === next && (c === '+' || c === '-')) ||
      (c === '?' && next === '.' && !/[0-9]/.test(this.char(2)));
    if (c === '(') {
      const previous = this.tokens.at(-1);
      const control =
        previous?.t === 'id' && previous.v === 'await' ? this.tokens.at(-2) : previous;
      this.parens.push(control?.t === 'id' && controlWords.has(control.v));
    }
    this.push('punct', pair ? c + next : c, this.line);
    if (c === ')' && this.parens.pop()) this.controlClose = this.tokens.at(-1);
    this.at += pair ? 2 : 1;
  }
}

const isPunct = (token: Token | undefined, v: string): boolean =>
  token?.t === 'punct' && token.v === v;
const isWord = (token: Token | undefined, v: string): boolean => token?.t === 'id' && token.v === v;
const isPlainString = (token: Token | undefined): token is Token =>
  token?.t === 'str' || (token?.t === 'tmpl' && !token.sub);

/** The string after the first `from` at brace depth 0, from position k on; undefined when the statement ends first. */
function fromString(tk: readonly Token[], k: number): Token | undefined {
  let depth = 0;
  for (let j = k; j < tk.length; j++) {
    const x = tk[j];
    if (isPunct(x, '{')) depth++;
    else if (isPunct(x, '}')) depth--;
    else if (depth === 0 && (isPunct(x, ';') || isWord(x, 'import') || isWord(x, 'export')))
      return undefined;
    else if (depth === 0 && isWord(x, 'from') && isPlainString(tk[j + 1])) return tk[j + 1];
  }
  return undefined;
}

type Found = FoundImport | FoundProblem | undefined;

function dynamicImportAt(tk: readonly Token[], i: number): Found {
  const line = tk[i]?.line ?? 0;
  const arg = tk[i + 2];
  if (!(isPlainString(arg) && (isPunct(tk[i + 3], ')') || isPunct(tk[i + 3], ','))))
    return { line, message: 'dynamic import with a computed specifier' };
  // `typeof import('x')` is a type query; any other import() loads the module (an
  // `import('x').T` in a type annotation counts as value too: stricter, never looser).
  return { specifier: arg.v, kind: isWord(tk[i - 1], 'typeof') ? 'type' : 'value', line };
}

function importAt(tk: readonly Token[], i: number): Found {
  const next = tk[i + 1];
  const line = tk[i]?.line ?? 0;
  if (isPunct(next, '.')) return undefined; // import.meta
  if (isPunct(next, '(')) return dynamicImportAt(tk, i);
  if (isPlainString(next)) return { specifier: next.v, kind: 'value', line };
  const after = tk[i + 2];
  const typeOnly =
    isWord(next, 'type') && !(isWord(after, 'from') || isPunct(after, ',') || isPunct(after, '='));
  const source = fromString(tk, i + 1);
  if (source) return { specifier: source.v, kind: typeOnly ? 'type' : 'value', line };
  return tk.slice(i, i + 8).some((x) => isWord(x, 'require'))
    ? { line, message: 'import = require' }
    : undefined;
}

function exportAt(tk: readonly Token[], i: number): Found {
  const typeOnly =
    isWord(tk[i + 1], 'type') && (isPunct(tk[i + 2], '{') || isPunct(tk[i + 2], '*'));
  const k = typeOnly ? i + 2 : i + 1;
  if (!isPunct(tk[k], '{') && !isPunct(tk[k], '*')) return undefined;
  const source = fromString(tk, k);
  return (
    source && { specifier: source.v, kind: typeOnly ? 'type' : 'value', line: tk[i]?.line ?? 0 }
  );
}

/** The imports of one source text, and what the guard cannot read (a computed `import()` argument). */
export function importsOf(text: string): {
  readonly imports: readonly FoundImport[];
  readonly problems: readonly FoundProblem[];
} {
  const lexer = new Lexer(text);
  const tk = lexer.run();
  const imports: FoundImport[] = [];
  const problems: FoundProblem[] = [...lexer.problems];
  for (const [i, tok] of tk.entries()) {
    if (isWord(tok, 'createRequire'))
      problems.push({ line: tok.line, message: 'createRequire is not allowed' });
    if (tok.t !== 'id' || (tok.v !== 'import' && tok.v !== 'export')) continue;
    const prev = tk[i - 1];
    // A member named import or export, a property key or a label are not statements.
    if (isPunct(prev, '.') || isPunct(prev, '?.') || isPunct(tk[i + 1], ':')) continue;
    const found = tok.v === 'import' ? importAt(tk, i) : exportAt(tk, i);
    if (found === undefined) continue;
    if ('specifier' in found) imports.push(found);
    else problems.push(found);
  }
  return { imports, problems };
}

/** The file a relative specifier of `from` names, as the repository writes it; undefined when none of `known` fits. */
export function resolveImport(
  from: string,
  specifier: string,
  known: ReadonlySet<string>,
): string | undefined {
  const path = posix.normalize(posix.join(posix.dirname(from), specifier));
  return [path, `${path}.ts`, `${path}/index.ts`].find((candidate) => known.has(candidate));
}

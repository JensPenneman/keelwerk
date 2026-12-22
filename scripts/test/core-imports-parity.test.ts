import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import type * as Typescript from '../../packages/cli/node_modules/typescript-6/lib/typescript.js';
import { typeScriptFilesUnder } from '../check-core-areas.ts';
import { importsOf } from '../core-imports.ts';
import { isTestFile } from '../core-ratchet.ts';
import { repositoryRoot } from './support/core-areas-fixture.ts';

// The TypeScript parser the workspace already has for the CLI, reached without a dependency entry of
// the scripts: it is the oracle the import finder must agree with, file by file.
const ts = createRequire(join(repositoryRoot, 'packages/cli/package.json'))(
  'typescript-6',
) as typeof Typescript;

const entry = (specifier: string, kind: string, line: number): string =>
  `${line} ${kind} ${specifier}`;

/** The import specifiers of a text as the parser sees them: `<line> <kind> <specifier>`, in source order. */
function parserImports(text: string): string[] {
  const file = ts.createSourceFile('x.ts', text, ts.ScriptTarget.Latest, true);
  const found: string[] = [];
  const add = (specifier: string, kind: string, at: number): void => {
    found.push(entry(specifier, kind, file.getLineAndCharacterOfPosition(at).line + 1));
  };
  const visit = (node: Typescript.Node): void => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier))
      add(
        node.moduleSpecifier.text,
        node.importClause?.isTypeOnly ? 'type' : 'value',
        node.getStart(),
      );
    else if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    )
      add(node.moduleSpecifier.text, node.isTypeOnly ? 'type' : 'value', node.getStart());
    else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const argument = node.arguments[0];
      if (argument && ts.isStringLiteralLike(argument))
        add(argument.text, 'value', node.getStart());
    } else if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteral(node.argument.literal)
    ) {
      const keyword = node
        .getChildren(file)
        .find((child) => child.kind === ts.SyntaxKind.ImportKeyword);
      add(
        node.argument.literal.text,
        node.isTypeOf ? 'type' : 'value',
        (keyword ?? node).getStart(),
      );
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

const finderImports = (text: string): string[] =>
  importsOf(text).imports.map(({ specifier, kind, line }) => entry(specifier, kind, line));

test('the finder lists the same import specifiers as the parser in every scanned file of core/src', async () => {
  const directory = join(repositoryRoot, 'packages/core/src');
  const files = (await typeScriptFilesUnder(directory)).filter((path) => !isTestFile(path));
  expect(files.length).toBeGreaterThan(1000);
  const different: string[] = [];
  for (const path of files) {
    const text = await readFile(join(directory, path), 'utf8');
    if (finderImports(text).join('\n') !== parserImports(text).join('\n')) different.push(path);
  }
  expect(different).toEqual([]);
});

const corpus: Readonly<Record<string, string>> = {
  'a regex literal after an if condition, then an import on the same line':
    "if (a) /'/.test(s); import '../b/b.ts';\n",
  'a regex literal after while and for conditions':
    "while (a) /'/.test(s); for (;;) /\"/.test(s); import '../b/b.ts';\n",
  'a division after a postfix operator, the path on the next line':
    "i++ / 2; await import(\n'../b/b.ts');\n",
  'a division after a decrement and a closing bracket':
    "j-- / 2; k[0] / 2; await import('../b/b.ts');\n",
  'export * with the path on the next line': "export *\n  from\n  '../b/b.ts';\n",
  'a comment between the keyword and the specifier':
    "import /* c */ '../b/b.ts';\nexport * from /* c */ '../c/c.ts';\nimport { a } from // c\n'../b/b.ts';\n",
  'an inline type import with the path on the next line':
    "import { type A } from\n'../b/b.ts';\nimport type { B } from\n'../c/c.ts';\n",
  'a trailing comment and strings with import-like text':
    "const s = \"import { x } from '../b/b.ts'\"; // import '../c/c.ts'\nconst t = `from '../b/b.ts'`;\nconst r = /import '..\\/b'/;\nimport '../b/b.ts';\n",
  'a property named like a keyword before a division':
    "x.of / 2; x?.yield / 2; x.in / 2; import '../b/b.ts';\n",
  'a regex literal after export default': "export default /'/; import '../b/b.ts';\n",
  'a regex literal after a for await condition':
    "async function f() { for await (const a of b) /'/.test(s); import '../b/b.ts'; }\n",
  'a typeof import type and a bare specifier':
    "export type T = typeof import('../b/b.ts');\nimport { v } from 'vitest';\nexport type U = import('../c/c.ts').C;\n",
};

test.each(Object.entries(corpus))('the finder agrees with the parser on %s', (_name, text) => {
  expect(finderImports(text)).toEqual(parserImports(text));
  expect(parserImports(text).length).toBeGreaterThan(0);
});

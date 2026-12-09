import { expect, test } from 'vitest';
import { checkMermaid } from '../src/checks/check-mermaid.ts';
import { sitePages } from '../src/pages/site-pages.ts';
import { tempRoot } from './support/temp-root.ts';

const problemsOf = async (code: string): Promise<readonly string[]> => {
  const root = tempRoot({ 'README.md': `# Home\n\n\`\`\`mermaid\n${code}\n\`\`\`\n` });
  return (await checkMermaid(root, sitePages(root))).map(
    (problem) => `${problem.file}:${problem.line}: ${problem.message.split(':')[0]}`,
  );
};

test('a valid flowchart passes; a syntax error is reported with file and line', async () => {
  expect(await problemsOf('flowchart TD\n  A --> B\n  classDef x fill:#fff')).toEqual([]);
  expect(await problemsOf('flowchart TD\n  A -->')).toEqual([
    'README.md:3: the Mermaid block does not parse',
  ]);
});

test('a diagram type GitHub may not draw is reported', async () => {
  expect(await problemsOf('mindmap\n  root')).toEqual([
    'README.md:3: the diagram type "mindmap" is not one GitHub draws (allowed',
  ]);
});

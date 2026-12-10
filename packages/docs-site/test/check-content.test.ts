import { expect, test } from 'vitest';
import { checkContent } from '../src/checks/check-content.ts';
import { sitePages } from '../src/pages/site-pages.ts';
import { tempRoot } from './support/temp-root.ts';

const problemsOf = (source: string): readonly string[] => {
  const root = tempRoot({ 'README.md': source });
  return checkContent(root, sitePages(root)).map(
    (problem) => `${problem.line}: ${problem.message}`,
  );
};

test('TODO in prose or in a comment, coming soon and an empty section are reported; a heading with sub-sections is not', () => {
  expect(
    problemsOf(
      [
        '# Home',
        '',
        'This TODO stays.',
        '',
        '<!-- src: TODO-FACT -->',
        '',
        'Coming soon: more.',
        '',
        '## Parent',
        '',
        '### Child',
        '',
        'Text.',
        '',
        '## Empty',
        '',
        '## Last',
      ].join('\n'),
    ),
  ).toEqual([
    '3: the word TODO is not allowed on a page',
    '5: the word TODO is not allowed on a page',
    '7: a page does not say "coming soon"',
    '15: the section is empty',
    '17: the section is empty',
  ]);
});

test('a section that holds only a comment is empty', () => {
  expect(problemsOf('# Home\n\n## Section\n\n<!-- src: a.ts:1 -->\n\n## Next\n\nText.\n')).toEqual([
    '3: the section is empty',
  ]);
});

test('a code fence that names a file is reported; other fence metadata is not', () => {
  expect(
    problemsOf(
      '# Home\n\nText.\n\n```ini file="/.env"\n```\n\n```ts title="a.ts" profile=x\nconst a = 1;\n```\n',
    ),
  ).toEqual([
    '5: a code fence does not name a file (file=): Rspress would copy that file into the page',
  ]);
});

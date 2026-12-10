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

test('a reference image and an image that is no picture file are reported; inline pictures are not', () => {
  expect(
    problemsOf(
      [
        '# Home',
        '',
        '![ref][pic] ![a](./a.png) ![b](../b.svg?x=1#y) ![c](c.JPEG)',
        '',
        '![page](docs/a.md) ![data](./d.json) ![code](./e.ts) ![env](./f)',
        '',
        '![root](/logo.png)',
        '',
        '![remote](https://example.com/a.png) ![data](data:image/png;base64,AAAA)',
        '',
        '<img src="./g.png" alt="g"> <img src="./h.js">',
        '',
        '[pic]: ./p.png',
      ].join('\n'),
    ),
  ).toEqual([
    '3: write an image inline (![alt](path)): the site bundles only inline images',
    '5: an image names no picture file (.png, .jpg, .jpeg, .gif, .svg, .webp, .avif)',
    '5: an image names no picture file (.png, .jpg, .jpeg, .gif, .svg, .webp, .avif)',
    '5: an image names no picture file (.png, .jpg, .jpeg, .gif, .svg, .webp, .avif)',
    '5: an image names no picture file (.png, .jpg, .jpeg, .gif, .svg, .webp, .avif)',
    '7: an image path does not start with /: the site has no public directory',
    '9: an image names a file of this repository, not a URL: a visitor would load it from another origin',
    '9: an image names a file of this repository, not a URL: a visitor would load it from another origin',
    '11: an image names no picture file (.png, .jpg, .jpeg, .gif, .svg, .webp, .avif)',
  ]);
});

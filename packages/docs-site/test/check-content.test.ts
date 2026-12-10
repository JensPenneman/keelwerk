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
    '9: an image names a file of this repository, not a URL',
    '9: an image names a file of this repository, not a URL',
  ]);
});

const htmlMessage =
  'write an image as ![alt](path) and no HTML that loads a file: the site bundles no HTML image';

test('raw HTML that would load a file is reported, in any place; a comment, a code span and a bare tag are not', () => {
  expect(
    problemsOf(
      [
        '# Home',
        '',
        '<img src="./g.png" alt="g"> <img src="./h.js">',
        '',
        '<img srcset="https://evil.example/p.png 1x" alt="">',
        '',
        '<image src="https://evil.example/q.png">',
        '',
        '<video poster="https://evil.example/r.png"></video>',
        '',
        '<table background=http:evil.example/p.png>',
        '<tr><td>x</td></tr>',
        '</table>',
        '',
        '## Head <img src="https://evil.example/p.png">',
        '',
        '| a |',
        '| - |',
        '| <img src="https://evil.example/s.png"> |',
        '',
        '<!-- <img src=x> -->',
        '',
        '<!-- one --><img src=https://evil.example/t.png><!-- two -->',
        '',
        '',
        '<!--> <img src="https://evil.example/a.png"> -->',
        '',
        '<!---> <img src="https://evil.example/b.png"> -->',
        '',
        '<!-- x --!> <img src="https://evil.example/c.png"> <!-- y -->',
        '',
        'A `<public id>` code span, a <br> and <b>bold</b> text.',
      ].join('\n'),
    ),
  ).toEqual([
    `3: ${htmlMessage}`,
    `3: ${htmlMessage}`,
    `5: ${htmlMessage}`,
    `7: ${htmlMessage}`,
    `9: ${htmlMessage}`,
    `11: ${htmlMessage}`,
    `15: ${htmlMessage}`,
    `19: ${htmlMessage}`,
    `23: ${htmlMessage}`,
    `26: ${htmlMessage}`,
    `28: ${htmlMessage}`,
    `30: ${htmlMessage}`,
  ]);
});

test('a page that starts with front matter is reported, after a byte-order mark too', () => {
  const message =
    '1: a page has no front matter: the builder turns its head list into tags that load or redirect';
  const head =
    '---\nhead:\n  - - meta\n    - http-equiv: refresh\n      content: 0;url=https://evil.example/\n---\n\n# Home\n\nText.\n';
  expect(problemsOf(head)).toEqual([message]);
  expect(problemsOf(`\uFEFF${head}`)).toEqual([message]);
  expect(problemsOf(`\n\n${head}`)).toEqual([message]);
  expect(problemsOf(`\uFEFF\r\n${head.replaceAll('\n', '\r\n')}`)).toEqual([message]);
  expect(problemsOf('# Home\n\nText.\n\n---\n\nMore text.\n')).toEqual([]);
});

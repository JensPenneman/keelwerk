import type { Root } from 'mdast';
import { expect, test } from 'vitest';
import { remarkSiteLinks } from '../src/site/remark-site-links.ts';

const transform = remarkSiteLinks({
  root: '/r',
  pages: [
    { path: 'docs/concepts/a.md', section: 'concepts', route: '/docs/concepts/a', title: 'A' },
  ],
  repositoryUrl: 'https://example.org/repo',
});

test('a link to README.md becomes /, a non-page repository file its GitHub view, a Mermaid click target its route', () => {
  const tree: Root = {
    type: 'root',
    children: [
      {
        type: 'paragraph',
        children: [
          { type: 'link', url: '../../../../README.md', children: [] },
          { type: 'link', url: '../../../../LICENSE.md#terms', children: [] },
          { type: 'link', url: '../../../../docs/concepts/a.md#part', children: [] },
          { type: 'link', url: 'https://example.org/x', children: [] },
          { type: 'link', url: '#here', children: [] },
        ],
      },
      {
        type: 'code',
        lang: 'mermaid',
        value:
          'flowchart TD\n  S1["a"]\n  click S1 href "../../../../docs/concepts/a.md"\n  click S1 "../../../../README.md"',
      },
    ],
  };
  transform(tree, { path: '/r/packages/x/docs/flows/f.md' });
  const paragraph = tree.children[0];
  expect(
    paragraph?.type === 'paragraph' &&
      paragraph.children.map((node) => (node.type === 'link' ? node.url : '')),
  ).toEqual([
    '/',
    'https://example.org/repo/blob/main/LICENSE.md#terms',
    '/docs/concepts/a#part',
    'https://example.org/x',
    '#here',
  ]);
  expect(tree.children[1]).toMatchObject({
    value: 'flowchart TD\n  S1["a"]\n  click S1 href "/docs/concepts/a"\n  click S1 "/"',
  });
});

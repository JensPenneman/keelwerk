import { expect, test } from 'vitest';
import { checkMermaid } from '../src/checks/check-mermaid.ts';
import { sitePages } from '../src/pages/site-pages.ts';
import { tempRoot } from './support/temp-root.ts';

const rule =
  'a diagram names no URL, no backslash, no url(, no tag that loads a file and no tag with an attribute';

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

test('a diagram that names a URL, an <img> or an init directive is reported; a click line is not', async () => {
  expect(await problemsOf('flowchart TD\n  A["<img src=\'https://example.com/p.png\'>"]')).toEqual([
    'README.md:5: a diagram names no URL, no backslash, no url(, no tag that loads a file and no tag with an attribute',
  ]);
  expect(await problemsOf('flowchart TD\n  A@{ img: "//example.com/p.png", h: 9 }')).toEqual([
    'README.md:5: a diagram names no URL, no backslash, no url(, no tag that loads a file and no tag with an attribute',
  ]);
  expect(await problemsOf('flowchart TD\n  A["<IMG src=x>"]')).toEqual([
    'README.md:5: a diagram names no URL, no backslash, no url(, no tag that loads a file and no tag with an attribute',
  ]);
  expect(
    await problemsOf('%%{init: {"themeCSS": "a {color: red}"}}%%\nflowchart TD\n  A --> B'),
  ).toEqual(['README.md:4: a %%{init directive is not allowed']);
  expect(
    await problemsOf('flowchart TD\n  A --> B\n  click A href "https://example.org/x"'),
  ).toEqual([]);
});

test('a click statement is checked after its first string: a tooltip that loads or carries HTML attributes is reported', async () => {
  const message = rule;
  expect(await problemsOf('flowchart TD\n  A --> B\n  click A href "/ok" "<img src=x>"')).toEqual([
    `README.md:6: ${message}`,
  ]);
  expect(await problemsOf('flowchart TD\n  A --> B\n  click A href "/ok" "<b x=1>t</b>"')).toEqual([
    `README.md:6: ${message}`,
  ]);
  expect(
    await problemsOf(
      'classDiagram\n  class A\n  click A href "./x.md" "<img src=https://evil.example/p.png>"',
    ),
  ).toEqual([`README.md:6: ${message}`]);
  expect(await problemsOf('flowchart TD\n  A --> B\n  click A href "/ok" "tip" _blank')).toEqual(
    [],
  );
  expect(
    await problemsOf('flowchart TD\n  A --> B\n  click A href "https://example.org/x"'),
  ).toEqual([]);
});

test('tags with attributes, slashless schemes and image shapes are reported; bare tags are not', async () => {
  const message = rule;
  expect(
    await problemsOf(
      'flowchart TD\n  A["<table background=http:evil.example/p.png><tr><td>x</td></tr></table>"]',
    ),
  ).toEqual([`README.md:5: ${message}`]);
  expect(
    await problemsOf(
      'flowchart TD\n  A["<span style=\'background:image-set(#quot;http:evil.example/p.png#quot; 1x)\'>x</span>"]',
    ),
  ).toEqual([`README.md:5: ${message}`]);
  expect(await problemsOf('flowchart TD\n  A["<div style=\'color:red\'>x</div>"]')).toEqual([
    `README.md:5: ${message}`,
  ]);
  expect(await problemsOf('flowchart TD\n  A@{ img: "http:evil.example/p.png", h: 9 }')).toEqual([
    `README.md:5: ${message}`,
  ]);
  expect(await problemsOf('flowchart TD\n  A@{ img: "logo.png", h: 9 }')).toEqual([
    'README.md:5: a diagram has no shape data (@{ ... })',
  ]);
  expect(
    await problemsOf('flowchart TD\n  A@{\n  ? img\n  : "#47;#47;evil.example/p.png"\n  h: 9\n  }'),
  ).toEqual(['README.md:5: a diagram has no shape data (@{ ... })']);
  expect(await problemsOf('flowchart TD\n  A@{ label: "}", img: "logo.png" }')).toEqual([
    'README.md:5: a diagram has no shape data (@{ ... })',
  ]);
  expect(await problemsOf('flowchart TD\n  A["a<br>b <b>c</b>"]')).toEqual([]);
});

test('a backslash host, url(, a loading tag and a statement after a click statement are reported', async () => {
  const message = rule;
  expect(await problemsOf('flowchart TD\n  A["<image src=\'\\\\evil.example/p.png\'>"]')).toEqual([
    `README.md:5: ${message}`,
  ]);
  expect(await problemsOf('flowchart TD\n  A["<picture>"]')).toEqual([`README.md:5: ${message}`]);
  expect(
    await problemsOf('flowchart TD\n  A["<span style=\'background:url(x.png)\'>x</span>"]'),
  ).toEqual([`README.md:5: ${message}`]);
  expect(
    await problemsOf(
      'flowchart TD\n  A --> B\n  click A href "/ok"; B["<img src=\'https://evil.example/p.png\'>"]',
    ),
  ).toEqual([`README.md:6: ${message}`]);
  expect(await problemsOf('flowchart TD\n  A --> B\n  click A href "/ok" "tip" _blank')).toEqual(
    [],
  );
});

test('a quoted label that spans lines is checked as one text, and reported where the match starts', async () => {
  expect(
    await problemsOf(
      'flowchart TD\n  A["<table\n  background=\'#47;#47;evil.example/p.png\'>x</table>"]',
    ),
  ).toEqual([`README.md:5: ${rule}`]);
});

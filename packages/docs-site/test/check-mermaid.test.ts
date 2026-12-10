import { expect, test } from 'vitest';
import { checkMermaid } from '../src/checks/check-mermaid.ts';
import { sitePages } from '../src/pages/site-pages.ts';
import { tempRoot } from './support/temp-root.ts';

const rule =
  'a diagram names no URL, no backslash, no url(, no tag that loads a file and no tag with an attribute';

const entity =
  'a diagram uses no entity code (#...;): Mermaid turns it into a character that can build a URL or a tag';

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
  ).toEqual(['README.md:4: a %%{ directive is not allowed']);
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
  ).toEqual([`README.md:5: ${entity.split(':')[0]}`]);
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
  ).toEqual([
    'README.md:5: a diagram has no shape data (@{ ... })',
    `README.md:7: ${entity.split(':')[0]}`,
  ]);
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
  ).toEqual([
    'README.md:6: a click line is a plain link ("target" "tip"), never a call or a script address',
  ]);
  expect(await problemsOf('flowchart TD\n  A --> B\n  click A href "/ok" "tip" _blank')).toEqual(
    [],
  );
});

test('a quoted label that spans lines is checked as one text, and reported where the match starts', async () => {
  expect(
    await problemsOf(
      'flowchart TD\n  A["<table\n  background=\'#47;#47;evil.example/p.png\'>x</table>"]',
    ),
  ).toEqual([`README.md:5: ${rule}`, `README.md:6: ${entity.split(':')[0]}`]);
});

test('an entity code is reported on a style line, on a classDef and its class, and in a tooltip', async () => {
  expect(
    await problemsOf(
      'stateDiagram-v2\n  A --> B\n  style A mask-image:url#40;#47;#47;evil.example/m.png#41;',
    ),
  ).toEqual([`README.md:6: ${entity.split(':')[0]}`]);
  expect(
    await problemsOf(
      'stateDiagram-v2\n  A --> B\n  classDef x cursor:url#40;#47;#47;evil.example/c.png#41;\n  class A x',
    ),
  ).toEqual([`README.md:6: ${entity.split(':')[0]}`]);
  expect(
    await problemsOf('flowchart TD\n  A --> B\n  click A href "/ok" "#60;img src=x#62;"'),
  ).toEqual([`README.md:6: ${entity.split(':')[0]}`]);
  expect(await problemsOf('flowchart TD\n  A["a #quot;b#quot;"] --> B')).toEqual([
    `README.md:5: ${entity.split(':')[0]}`,
  ]);
});

test('the probe inputs of the hardening passes stay refused', async () => {
  for (const label of [
    'A["<img srcset=\'https://evil.example/p.png 1x\'>"]',
    'A["<video poster=\'https://evil.example/p.png\'>"]',
    'A["<iframe src=\'https://evil.example/\'>"]',
    'A["<link rel=stylesheet href=\'https://evil.example/a.css\'>"]',
    'A["<img src=x>"]',
    'A["<p style=\'background:url(https://evil.example/p.png)\'>x</p>"]',
  ]) {
    expect(await problemsOf(`flowchart TD\n  ${label}`), label).toEqual([`README.md:5: ${rule}`]);
  }
});

test('every directive, one split over two lines, a placeholder spelling and a script click are reported', async () => {
  const directive = 'README.md:4: a %%{ directive is not allowed';
  expect(
    (await problemsOf('%%{\ninit: {"themeCSS": "a{color:red}"}}%%\nflowchart TD\n  A --> B'))[0],
  ).toContain('the diagram type "init');
  expect(
    await problemsOf('flowchart TD\n%%{\ninit: {"themeCSS": "a{color:red}"}}%%\n  A --> B'),
  ).toEqual(['README.md:5: a %%{ directive is not allowed']);
  expect(await problemsOf('%%{wrap}%%\nflowchart TD\n  A --> B')).toEqual([directive]);
  expect(await problemsOf('%%{config: {}}%%\nflowchart TD\n  A --> B')).toEqual([directive]);
  for (const label of ['ﬂ°°60¶ßimg', 'ﬂ°quot¶ß', '#35;', '#x28;', '#lt;']) {
    expect(await problemsOf(`flowchart TD\n  A["${label}"] --> B`), label).toEqual([
      `README.md:5: ${entity.split(':')[0]}`,
    ]);
  }
  const click = 'a click line is a plain link ("target" "tip"), never a call or a script address';
  for (const line of ['click A call f()', 'click A href "javascript:alert(1)"', 'click A f']) {
    expect(await problemsOf(`flowchart TD\n  A --> B\n  ${line}`), line).toEqual([
      `README.md:6: ${click.split(':')[0]}`,
    ]);
  }
});

test('diagram front matter is no diagram type', async () => {
  for (const code of [
    '---\nconfig:\n  themeCSS: x\n---\nflowchart TD\n  A --> B',
    '\n---\nconfig: {}\n---\nflowchart TD\n  A --> B',
    '%% c\n---\nconfig: {}\n---\nflowchart TD\n  A --> B',
  ]) {
    expect((await problemsOf(code))[0]).toContain('the diagram type "---" is not one');
  }
});

import { expect, test } from 'vitest';
import { checkOffSiteLoads } from '../src/checks/check-off-site-loads.ts';
import { tempRoot } from './support/temp-root.ts';

const messagesOf = (files: Readonly<Record<string, string>>): readonly string[] =>
  checkOffSiteLoads(tempRoot(files)).map((problem) => `${problem.file}: ${problem.message}`);

const clean = {
  'index.html':
    '<html><head><link rel="stylesheet" href="/static/css/a.css"><script src="/static/js/a.js"></script>' +
    '<script>const a = 1;</script></head><body><img src="data:image/png;base64,AAAA">' +
    '<a href="https://example.org/">out</a></body></html>',
  'static/css/a.css':
    'a{background:url(/static/image/a.png)} b{background:url(data:image/png;base64,AA)}',
  'static/js/a.js': 'const where = "file:///repository/node_modules/.pnpm/x/y.js";',
};

test('a site that loads only its own files and data addresses passes; a link to another site is no load', () => {
  expect(messagesOf(clean)).toEqual([]);
});

test('a script, link, image, srcset, frame, media element, style or meta refresh from elsewhere is reported', () => {
  const page = (body: string): Record<string, string> => ({ ...clean, 'index.html': body });
  const reported = (body: string): number => messagesOf(page(body)).length;
  expect(reported('<script src="https://evil.example/a.js"></script>')).toBe(1);
  expect(reported('<link rel="stylesheet" href="//evil.example/a.css">')).toBe(1);
  expect(reported('<img src="http:evil.example/p.png">')).toBe(1);
  expect(reported('<img srcset="/a.png 1x, https://evil.example/p.png 2x">')).toBe(1);
  expect(reported('<iframe src="https://evil.example/"></iframe>')).toBe(1);
  expect(reported('<video poster="https://evil.example/p.png"></video>')).toBe(1);
  expect(reported('<source src="\\\\evil.example\\a.mp4">')).toBe(1);
  expect(reported('<div style="background:url(https://evil.example/p.png)"></div>')).toBe(1);
  expect(reported('<style>@import "https://evil.example/a.css";</style>')).toBe(1);
  expect(reported('<meta http-equiv="refresh" content="0;url=https://evil.example/">')).toBe(1);
  expect(
    messagesOf({ ...clean, 'static/css/a.css': '@import url(https://evil.example/a.css);' }),
  ).toEqual([
    'static/css/a.css: a CSS url() or @import names https://evil.example/a.css: the site loads nothing from elsewhere',
  ]);
});

test('a backslash host, a tab inside the scheme, a bare meta refresh, a base and a form that leave the site are reported', () => {
  const reported = (body: string): number => messagesOf({ ...clean, 'index.html': body }).length;
  expect(reported('<img src="/\\evil.example/p.png">')).toBe(1);
  expect(reported('<img src="ht\ttps://evil.example/p.png">')).toBe(1);
  expect(reported('<img src="/\t/evil.example/p.png">')).toBe(1);
  expect(reported('<meta http-equiv="refresh" content="0;http://evil.example/">')).toBe(1);
  expect(reported('<base href="//evil.example/">')).toBe(1);
  expect(reported('<form action="https://evil.example/"></form>')).toBe(1);
  expect(reported('<meta http-equiv="refresh" content="5;/docs/">')).toBe(0);
  expect(reported('<base href="/"><form action="/search"></form>')).toBe(0);
});

test('a page nested thousands of elements deep is read and its load is reported', () => {
  const deep = `${'<div>'.repeat(5000)}<img src="https://evil.example/p.png">`;
  expect(messagesOf({ ...clean, 'index.html': deep })).toHaveLength(1);
});

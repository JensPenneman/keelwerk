import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { checkContentSecurityPolicy } from '../src/checks/check-content-security-policy.ts';
import { tempRoot } from './support/temp-root.ts';

const script = "const a = 'b';";
const hash = createHash('sha256').update(script).digest('base64');
const policy = (scriptSource: string): string =>
  `default-src 'self'; script-src ${scriptSource}; img-src 'self' data:; frame-src 'none'; object-src 'none'; base-uri 'none'`;
const conf = (value: string): string =>
  `server {\n  add_header Content-Security-Policy "${value}" always;\n}\n`;

const messagesOf = (nginx: string, html: string): readonly string[] => {
  const root = tempRoot({ 'dist/index.html': html, 'nginx.conf': nginx });
  return checkContentSecurityPolicy(join(root, 'dist'), join(root, 'nginx.conf')).map(
    (problem) => problem.message,
  );
};

test('a policy that names the hash of every inline script and the required directives passes', () => {
  expect(messagesOf(conf(policy(`'self' 'sha256-${hash}'`)), `<script>${script}</script>`)).toEqual(
    [],
  );
  expect(
    messagesOf(conf(policy("'self'")), '<script defer src="/static/js/a.js"></script>'),
  ).toEqual([]);
});

test('a missing header, a missing directive and an inline script without its hash are reported', () => {
  expect(messagesOf('server {}\n', '<html></html>')).toEqual([
    'no `add_header Content-Security-Policy "..." always;`: the site sends no policy',
  ]);
  expect(messagesOf(conf("default-src 'self'; script-src 'self'"), '<html></html>')).toEqual([
    "the policy lacks the directive img-src 'self' data:",
    "the policy lacks the directive frame-src 'none'",
    "the policy lacks the directive object-src 'none'",
    "the policy lacks the directive base-uri 'none'",
  ]);
  expect(messagesOf(conf(policy("'self'")), `<script>${script}</script>`)).toEqual([
    `an inline script has the hash 'sha256-${hash}', which the script-src of the policy does not name`,
  ]);
});

test('a header that is commented out is no header', () => {
  expect(
    messagesOf(
      `server {\n  # ${conf(policy("'self'")).split('\n')[1]?.trim()}\n}\n`,
      '<html></html>',
    ),
  ).toEqual(['no `add_header Content-Security-Policy "..." always;`: the site sends no policy']);
});

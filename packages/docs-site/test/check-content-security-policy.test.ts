import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { checkContentSecurityPolicy } from '../src/checks/check-content-security-policy.ts';
import { tempRoot } from './support/temp-root.ts';

const script = "const a = 'b';";
const hash = createHash('sha256').update(script).digest('base64');
const policy = (scriptSource: string): string =>
  `default-src 'none'; script-src ${scriptSource}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
const otherHeaders = [
  'add_header X-Content-Type-Options "nosniff" always;',
  'add_header Referrer-Policy "no-referrer" always;',
  'add_header Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()" always;',
  'add_header Cross-Origin-Opener-Policy "same-origin" always;',
  'add_header Cross-Origin-Resource-Policy "same-origin" always;',
  'add_header X-Frame-Options "DENY" always;',
  'add_header Cache-Control $cache always;',
];
const header = (value: string): string => `add_header Content-Security-Policy "${value}" always;`;
const conf = (value: string, rest: readonly string[] = otherHeaders, inner = ''): string =>
  `map $uri $cache { default "no-cache"; }\nserver {\n  server_tokens off;\n  ${[header(value), ...rest].join('\n  ')}\n  location / {\n    try_files $uri =404;\n${inner}  }\n}\n`;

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
  expect(messagesOf('server {}\n', '<html></html>').slice(-1)).toEqual([
    'no `add_header Content-Security-Policy "..." always;`: the site sends no policy',
  ]);
  expect(messagesOf(conf("default-src 'self'; script-src 'self'"), '<html></html>')).toEqual([
    "the policy lacks the directive default-src 'none'",
    "the policy lacks the directive style-src 'self' 'unsafe-inline'",
    "the policy lacks the directive img-src 'self' data:",
    "the policy lacks the directive font-src 'self'",
    "the policy lacks the directive connect-src 'self'",
    "the policy lacks the directive manifest-src 'self'",
    "the policy lacks the directive worker-src 'self'",
    "the policy lacks the directive base-uri 'none'",
    "the policy lacks the directive form-action 'none'",
    "the policy lacks the directive frame-ancestors 'none'",
  ]);
  expect(messagesOf(conf(policy("'self'")), `<script>${script}</script>`)).toEqual([
    `an inline script has the hash 'sha256-${hash}', which the script-src of the policy does not name`,
  ]);
});

test('a script-src that names anything but the site and hashes is reported', () => {
  expect(messagesOf(conf(policy("'self' 'unsafe-inline' https://evil.example")), '')).toEqual([
    "the script-src of the policy names 'unsafe-inline': only 'self' and hashes are allowed",
    "the script-src of the policy names https://evil.example: only 'self' and hashes are allowed",
  ]);
});

test('a header that is commented out is no header', () => {
  expect(
    messagesOf(`server {\n  # ${header(policy("'self'"))}\n}\n`, '<html></html>').slice(-1),
  ).toEqual(['no `add_header Content-Security-Policy "..." always;`: the site sends no policy']);
});

test('a header missing from the set, with the wrong value or without always is reported', () => {
  const without = otherHeaders.filter((line) => !line.includes('X-Frame-Options'));
  expect(messagesOf(conf(policy("'self'"), without), '')).toEqual([
    'the server does not send `add_header X-Frame-Options DENY always;`',
  ]);
  const wrong = otherHeaders.map((line) => line.replace('"DENY"', '"SAMEORIGIN"'));
  expect(messagesOf(conf(policy("'self'"), wrong), '')).toEqual([
    'the server does not send `add_header X-Frame-Options DENY always;`',
  ]);
  const sometimes = otherHeaders.map((line) => line.replace(' always;', ';'));
  expect(messagesOf(conf(policy("'self'"), sometimes), '')).toHaveLength(otherHeaders.length);
});

test('an add_header in a location or an if block, or outside the server block, is reported', () => {
  const lost =
    "it must sit directly in the server block, where a block of its own would drop the server's headers";
  expect(
    messagesOf(conf(policy("'self'"), otherHeaders, '    add_header X-Extra "1" always;\n'), ''),
  ).toEqual([`an add_header sits in a location block: ${lost}`]);
  expect(
    messagesOf(
      conf(policy("'self'"), otherHeaders, '    if ($a) { add_header X-Extra "1"; }\n'),
      '',
    ),
  ).toEqual([`an add_header sits in a if block: ${lost}`]);
  expect(messagesOf(`add_header X-Extra "1";\n${conf(policy("'self'"))}`, '')).toEqual([
    `an add_header sits in no server block: ${lost}`,
  ]);
});

test('a second server block, a missing server_tokens off, a wider style-src and an extra directive are reported', () => {
  const ok = conf(policy("'self'"));
  expect(messagesOf(`${ok}\nserver { listen 81; }\n`, '')).toEqual([
    'the file holds 2 server blocks: it must hold exactly one',
  ]);
  expect(messagesOf(ok.replace('server_tokens off;', ''), '')).toEqual([
    'the server block lacks `server_tokens off;`: the Server header would carry the version',
  ]);
  expect(messagesOf(ok.replace("style-src 'self' 'unsafe-inline'", 'style-src *'), '')).toEqual([
    "the policy lacks the directive style-src 'self' 'unsafe-inline'",
  ]);
  expect(
    messagesOf(
      ok.replace("frame-ancestors 'none'", "frame-ancestors 'none'; frame-src https://x.example"),
      '',
    ),
  ).toEqual([
    'the policy holds the directive frame-src https://x.example, which the site does not allow',
  ]);
});

test('an inline script with a data-src attribute still needs its hash', () => {
  expect(messagesOf(conf(policy("'self'")), '<script data-src="a">alert(1)</script>')).toHaveLength(
    1,
  );
});

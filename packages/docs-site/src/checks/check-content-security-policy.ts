import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DocsProblem } from '../docs-problem.ts';
import { readNginxConf } from './nginx-conf.ts';

const inlineScript = /<script(?![^>]*\ssrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi;
/** What the policy must say whatever else it holds: nothing loads from anywhere but the site. */
const requiredDirectives: readonly string[] = [
  "default-src 'none'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
];
/** The other headers every response carries; a value of `undefined` is any value. */
const requiredHeaders: Readonly<Record<string, string | undefined>> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
  'Cache-Control': undefined,
};
const scriptSource = /^(?:'self'|'sha256-[A-Za-z\d+/]+={0,2}')$/;

/**
 * The site sends a Content-Security-Policy and a fixed header set with every response, so a text
 * check that misses a way to load a file is not the only barrier. In `nginxConf` every header is an
 * `add_header ... always` directly in the `server` block: nginx drops the headers of an outer block
 * as soon as an inner block has an `add_header` of its own, so one inside a `location` or `if`
 * block is reported. The policy must hold the required directives, its `script-src` may name only
 * the site and hashes, and it must name the hash of every inline script of the built pages: a
 * script the policy does not name would not run.
 */
export function checkContentSecurityPolicy(
  outDir: string,
  nginxConf: string,
): readonly DocsProblem[] {
  const problems: DocsProblem[] = [];
  const problem = (file: string, message: string): void => {
    problems.push({ file, message });
  };
  const all = readNginxConf(readFileSync(nginxConf, 'utf8'));
  const headers = all.filter((directive) => directive.name === 'add_header');
  const servers = all.filter((directive) => directive.name === 'server').length;
  if (servers !== 1) {
    problem(nginxConf, `the file holds ${servers} server blocks: it must hold exactly one`);
  }
  if (
    !all.some(
      ({ name, args, context }) =>
        name === 'server_tokens' && args[0] === 'off' && context.join(' ') === 'server',
    )
  ) {
    problem(
      nginxConf,
      'the server block lacks `server_tokens off;`: the Server header would carry the version',
    );
  }
  for (const { context } of headers) {
    if (context.join(' ') !== 'server') {
      problem(
        nginxConf,
        `an add_header sits in ${context.length === 0 ? 'no server block' : `a ${context.at(-1)} block`}: it must sit directly in the server block, where a block of its own would drop the server's headers`,
      );
    }
  }
  const sent = new Map(
    headers
      .filter(({ context, args }) => context.join(' ') === 'server' && args.at(2) === 'always')
      .map(({ args }) => [(args[0] ?? '').toLowerCase(), args[1] ?? ''] as const),
  );
  for (const [name, value] of Object.entries(requiredHeaders)) {
    const actual = sent.get(name.toLowerCase());
    if (actual === undefined || (value !== undefined && actual !== value)) {
      problem(
        nginxConf,
        `the server does not send \`add_header ${name} ${value ?? '...'} always;\``,
      );
    }
  }
  const policy = sent.get('content-security-policy');
  if (policy === undefined) {
    problem(
      nginxConf,
      'no `add_header Content-Security-Policy "..." always;`: the site sends no policy',
    );
    return problems;
  }
  const directives = policy.split(';').map((directive) => directive.trim());
  for (const required of requiredDirectives) {
    if (!directives.includes(required)) {
      problem(nginxConf, `the policy lacks the directive ${required}`);
    }
  }
  const names = new Set([...requiredDirectives.map((d) => d.split(' ')[0]), 'script-src']);
  for (const directive of directives.filter((d) => d !== '')) {
    if (!names.has(directive.split(' ')[0])) {
      problem(
        nginxConf,
        `the policy holds the directive ${directive}, which the site does not allow`,
      );
    }
  }
  const scripts = directives.find((directive) => directive.startsWith('script-src '));
  for (const source of (scripts ?? '').split(' ').slice(1)) {
    if (!scriptSource.test(source)) {
      problem(
        nginxConf,
        `the script-src of the policy names ${source}: only 'self' and hashes are allowed`,
      );
    }
  }
  const pages = readdirSync(outDir, { recursive: true, withFileTypes: true }).filter(
    (entry) => entry.isFile() && entry.name.endsWith('.html'),
  );
  for (const page of pages) {
    const file = join(page.parentPath, page.name);
    for (const [, script] of readFileSync(file, 'utf8').matchAll(inlineScript)) {
      const hash = `'sha256-${createHash('sha256')
        .update(script ?? '')
        .digest('base64')}'`;
      if (scripts === undefined || !scripts.split(' ').includes(hash)) {
        problem(
          file,
          `an inline script has the hash ${hash}, which the script-src of the policy does not name`,
        );
      }
    }
  }
  return problems;
}

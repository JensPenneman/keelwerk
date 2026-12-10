import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DocsProblem } from '../docs-problem.ts';

const header = /^\s*add_header\s+Content-Security-Policy\s+"([^"]*)"\s+always\s*;/m;
const inlineScript = /<script(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi;
/** What the policy must say whatever else it holds: nothing from another origin, no plugin, no frame. */
const requiredDirectives: readonly string[] = [
  "default-src 'self'",
  "img-src 'self' data:",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
];

/**
 * The site sends a Content-Security-Policy with every response, so a text check that misses a way to
 * load a file is not the only barrier. The header of `nginxConf` must hold the required directives,
 * and its `script-src` must name the hash of every inline script of the built pages: a script the
 * policy does not name would not run.
 */
export function checkContentSecurityPolicy(
  outDir: string,
  nginxConf: string,
): readonly DocsProblem[] {
  const problems: DocsProblem[] = [];
  const policy = header.exec(readFileSync(nginxConf, 'utf8'))?.[1];
  if (policy === undefined) {
    problems.push({
      file: nginxConf,
      message: 'no `add_header Content-Security-Policy "..." always;`: the site sends no policy',
    });
    return problems;
  }
  const directives = policy.split(';').map((directive) => directive.trim());
  for (const required of requiredDirectives) {
    if (!directives.includes(required)) {
      problems.push({ file: nginxConf, message: `the policy lacks the directive ${required}` });
    }
  }
  const scriptSource = directives.find((directive) => directive.startsWith('script-src '));
  const pages = readdirSync(outDir, { recursive: true, withFileTypes: true }).filter(
    (entry) => entry.isFile() && entry.name.endsWith('.html'),
  );
  for (const page of pages) {
    const file = join(page.parentPath, page.name);
    for (const [, script] of readFileSync(file, 'utf8').matchAll(inlineScript)) {
      const hash = `'sha256-${createHash('sha256')
        .update(script ?? '')
        .digest('base64')}'`;
      if (scriptSource === undefined || !scriptSource.split(' ').includes(hash)) {
        problems.push({
          file,
          message: `an inline script has the hash ${hash}, which the script-src of the policy does not name`,
        });
      }
    }
  }
  return problems;
}

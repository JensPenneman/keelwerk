import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { checkBuiltSite } from '../checks/check-built-site.ts';
import { checkCategories } from '../checks/check-categories.ts';
import { checkContent } from '../checks/check-content.ts';
import { checkContentSecurityPolicy } from '../checks/check-content-security-policy.ts';
import { checkGanttCurrency } from '../checks/check-gantt-currency.ts';
import { checkLinks } from '../checks/check-links.ts';
import { checkMermaid } from '../checks/check-mermaid.ts';
import { checkOffSiteLoads } from '../checks/check-off-site-loads.ts';
import { checkOldPaths } from '../checks/check-old-paths.ts';
import type { DocsProblem } from '../docs-problem.ts';
import { sitePages } from '../pages/site-pages.ts';
import { readRoadmap } from '../roadmap/read-roadmap.ts';

const root = fileURLToPath(new URL('../../../..', import.meta.url));
async function main(args: readonly string[]): Promise<number> {
  const pages = sitePages(root);
  const problems: DocsProblem[] = [];
  if (args.includes('--built')) {
    const outDir = fileURLToPath(new URL('../../dist', import.meta.url));
    problems.push(
      ...checkBuiltSite(outDir, pages),
      ...checkOffSiteLoads(outDir),
      ...checkContentSecurityPolicy(
        outDir,
        fileURLToPath(new URL('../../nginx.conf', import.meta.url)),
      ),
    );
  } else {
    const { roadmap, problems: roadmapProblems } = readRoadmap(root);
    problems.push(
      ...checkCategories(root),
      ...checkOldPaths(root),
      ...checkLinks(root, pages),
      ...checkContent(root, pages),
      ...(await checkMermaid(root, pages)),
      ...roadmapProblems,
      ...(roadmap === undefined ? [] : checkGanttCurrency(root, roadmap)),
    );
  }
  for (const { file, line, message } of problems) {
    process.stderr.write(`${file}${line === undefined ? '' : `:${line}`}: ${message}\n`);
  }
  if (problems.length === 0) {
    process.stdout.write('docs: no problem\n');
  }
  return problems.length === 0 ? 0 : 1;
}

// The binary's entry point: running it is the point of this file.
// biome-ignore lint/plugin: the bin file runs `main` when it is executed
process.exitCode = await main(process.argv.slice(2));

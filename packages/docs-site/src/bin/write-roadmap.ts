import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { ganttOf } from '../roadmap/gantt-of.ts';
import { readRoadmap } from '../roadmap/read-roadmap.ts';
import { replaceRoadmapBlock } from '../roadmap/replace-roadmap-block.ts';

const root = fileURLToPath(new URL('../../../..', import.meta.url));
const roadmapPage = join(root, 'docs/roadmap/README.md');

function main(): number {
  const { roadmap, problems } = readRoadmap(root);
  if (roadmap === undefined || problems.length > 0) {
    for (const { file, line, message } of problems) {
      process.stderr.write(`${file}${line === undefined ? '' : `:${line}`}: ${message}\n`);
    }
    return 1;
  }
  writeFileSync(
    roadmapPage,
    replaceRoadmapBlock(readFileSync(roadmapPage, 'utf8'), ganttOf(roadmap)),
  );
  process.stdout.write('docs/roadmap/README.md: the roadmap block is written\n');
  return 0;
}

// The binary's entry point: running it is the point of this file.
// biome-ignore lint/plugin: the bin file runs `main` when it is executed
process.exitCode = main();

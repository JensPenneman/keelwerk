import process from 'node:process';
import { build } from '@rspress/core';
import { siteConfig } from '../../src/site/site-config.ts';

/** Builds the site of the repository root given as the first argument into the directory given as the second. */
async function main(root: string, out: string): Promise<void> {
  await build({ docDirectory: root, config: siteConfig(root, out) });
}

// The script's entry point: running it is the point of this file.
await main(process.argv[2] ?? '', process.argv[3] ?? '');

import { join } from 'node:path';
import type { RspressPlugin } from '@rspress/core';

/** Adds the README of the repository root as the home page: Rspress maps paths only, and `README.md` would be `/README`. */
export function siteRoutesPlugin(root: string): RspressPlugin {
  return {
    name: 'keelwerk-site-routes',
    addPages: () => [{ routePath: '/', filepath: join(root, 'README.md') }],
  };
}

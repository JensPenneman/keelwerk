import { fileURLToPath } from 'node:url';
import { defineConfig } from '@rspress/core';
import { siteConfig } from './src/site/site-config.ts';

export default defineConfig(
  siteConfig(
    fileURLToPath(new URL('../..', import.meta.url)),
    fileURLToPath(new URL('dist', import.meta.url)),
  ),
);

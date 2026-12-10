// The program the type budget "compose-app-3" counts, less compose-modules.ts: what defineApp adds over three modules. It is not a test.
import { defineApp } from '@keelwerk/core';
import { composeModules } from './compose-modules.ts';

const { m01, m02, m03 } = composeModules;

export const measured = defineApp({ id: 'bench-3', modules: [m01, m02, m03] as const });

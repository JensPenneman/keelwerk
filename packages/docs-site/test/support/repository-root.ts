import { fileURLToPath } from 'node:url';

/** The root of the keelwerk repository this package lives in. */
export const repositoryRoot: string = fileURLToPath(new URL('../../../..', import.meta.url));

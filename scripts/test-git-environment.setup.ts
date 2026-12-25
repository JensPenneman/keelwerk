import { env } from 'node:process';

/**
 * Variables such as GIT_DIR make a git process work on the repository they name instead of the one of
 * its directory, and git sets them for the hooks it starts. Every project loads this file (see
 * test-limits.ts), so a test and every program it starts run without them.
 */
for (const name of Object.keys(env)) {
  if (name.startsWith('GIT_')) Reflect.deleteProperty(env, name);
}

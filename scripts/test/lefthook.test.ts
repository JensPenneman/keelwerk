import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const text = readFileSync(new URL('../../lefthook.yml', import.meta.url), 'utf8');

test('every command of a git hook starts by clearing the variables that name a repository', () => {
  expect(text).toMatch(/^ {2}clear-git-env: unset \$\(git rev-parse --local-env-vars /m);
  const commands = [...text.matchAll(/^[ -]+run: (?:\|\s+|["'])?(.*)$/gm)].map(
    ([, first]) => first,
  );
  expect(commands.length).toBeGreaterThanOrEqual(5);
  for (const command of commands) expect(command).toMatch(/^\{clear-git-env\}/);
});

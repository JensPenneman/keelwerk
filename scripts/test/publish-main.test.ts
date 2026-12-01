import { afterEach, expect, test } from 'vitest';
import { main } from '../publish-packages.ts';
import { envOf, fake, removeRoots, root } from './support/publish-fake.ts';

afterEach(removeRoots);

const argv = ['--tarballs', '/t', '--publish'];
const taken =
  'npm error code E403\nnpm error 403 You cannot publish over the previously published versions: 0.1.0';

test('the command line returns the exit code of the rows: 0 when all went well, 1 for a refusal seen in words alone', async () => {
  const token = envOf('JensPenneman/keelwerk', 'refs/heads/main', 'a-token-to-use');
  expect(await main(argv, root(), token, fake().run)).toBe(0);
  const trusted = envOf('JensPenneman/keelwerk', 'refs/heads/main', '');
  const refused = fake({ stage: () => ({ code: 1, output: taken }) }).run;
  expect(await main(argv, root(), trusted, refused)).toBe(1);
});

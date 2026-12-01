import { expect, test } from 'vitest';
import { maskSecrets } from '../mask-secrets.ts';
import { answerOf, leaks, planted } from './support/planted-secrets.ts';

test('every shape of a secret in every place of the answer is masked', () => {
  const { env, shapes } = planted(1);
  // The probe sees what it looks for: the unmasked answer leaks every shape.
  for (const shape of shapes) expect(leaks(answerOf([shape]), [shape]).length).toBeGreaterThan(0);
  for (const shape of shapes) {
    const masked = maskSecrets(answerOf([shape]), env);
    expect(leaks(masked, [shape]), shape.text.slice(0, 10)).toEqual([]);
  }
});

test('the lines that tell the route are kept byte for byte', () => {
  const kept = [
    'npm error code E401',
    'npm verbose oidc Successfully retrieved and set token',
    'npm verbose oidc Failed token exchange request with body message: not found',
    '+ @x/a@0.1.0 (staged with id aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee)',
    'npm http fetch POST 201 https://registry.npmjs.org/-/stage/package/@x%2fa 12ms',
  ].join('\n');
  expect(maskSecrets(kept, {})).toBe(kept);
});

test('a value of the environment is masked raw and encoded when its name says secret and it has 8 characters', () => {
  const env = Object.fromEntries([
    ['NODE_AUTH_TOKEN', 'a b/c+d=e'],
    ['SHORT_TOKEN', 'abc1234'],
    ['HOME', '/Users/somebody-long'],
  ]);
  const answer = 'raw a b/c+d=e encoded a%20b%2Fc%2Bd%3De short abc1234 home /Users/somebody-long';
  expect(maskSecrets(answer, env)).toBe(
    'raw *** encoded *** short abc1234 home /Users/somebody-long',
  );
});

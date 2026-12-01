import { expect, test } from 'vitest';
import { unreleased } from '../trusted-exchange.ts';

test('the answers npm gives are told apart as before', () => {
  expect(unreleased('npm error code E404\nnpm error 404 Not Found')).toBe(true);
  expect(unreleased('[\n  "0.0.0-stage"\n]')).toBe(true);
  expect(unreleased('["0.0.0-stage", "0.1.0-rc.1"]')).toBe(true);
  expect(unreleased('[]')).toBe(true);
  expect(unreleased('[\n  "0.0.0-stage",\n  "0.1.0"\n]')).toBe(false);
  expect(unreleased('"0.1.0"')).toBe(false);
  expect(unreleased('"0.1.0-rc.1"')).toBe(true);
  expect(unreleased('"0.1.0"\r\n')).toBe(false);
  expect(unreleased('')).toBe(false);
  expect(unreleased('npm warn something')).toBe(false);
});

test('a notice or a warning beside the answer is not read', () => {
  const beside = (answer: string) =>
    `npm warn config [deprecated] "x"\nnpm notice New major available\n${answer}\nnpm notice Run npm install\n`;
  expect(unreleased(beside('["0.0.0-stage"]'))).toBe(true);
  expect(unreleased(beside('["0.0.0-stage", "0.1.0"]'))).toBe(false);
  expect(unreleased(beside('"0.1.0"'))).toBe(false);
});

test('only a finished list of strings is an answer', () => {
  expect(unreleased('["0.0.0-stage" "0.1.0"]')).toBe(false);
  expect(unreleased('["0.0.0-stage",]')).toBe(false);
  expect(unreleased('["0.0.0-stage"')).toBe(false);
  expect(unreleased('[0]')).toBe(false);
  expect(unreleased('["0.0.0\\u002dstage"]')).toBe(false);
  // The text after an opening quote that never closes is not read again for a bracket of its own.
  expect(unreleased('npm warn ["see [] below\nnpm notice done')).toBe(false);
  // A list that failed is passed over; a later one is still found.
  expect(unreleased('["a" x\n["0.0.0-stage"]')).toBe(true);
});

test('the shape that made the old pattern backtrack is classified, whatever its length', () => {
  const many = 50_000;
  expect(unreleased(`["${' ""'.repeat(many)}`)).toBe(false);
  expect(unreleased(`["${' ""'.repeat(many)}]`)).toBe(false);
  expect(unreleased(`["a-1"${' "a-1"'.repeat(many)}`)).toBe(false);
  expect(unreleased(`["${'a-1", "'.repeat(many)}a-1"]`)).toBe(true);
  expect(unreleased(`[${'"a-1",\n'.repeat(many)}"0.1.0"]`)).toBe(false);
  expect(unreleased(`${'["a" '.repeat(many)}`)).toBe(false);
  expect(unreleased(`${'["["'.repeat(many)}`)).toBe(false);
});

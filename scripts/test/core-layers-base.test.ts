import { expect, test } from 'vitest';
import { coreLayersBase } from '../core-layers-base.ts';

const zeros = '0000000000000000000000000000000000000000';
const event = { event: 'push', ref: 'refs/heads/main', before: 'aaa', pullRequestBase: '' };
const never = (): string => {
  throw new Error('the merge base must not be asked');
};

test('a push compares with its before commit', () => {
  expect(coreLayersBase(event, never)).toEqual({ base: 'aaa' });
});

test('a pull request compares with its base commit, whatever else the event carries', () => {
  expect(
    coreLayersBase(
      { event: 'pull_request', ref: 'refs/pull/7/merge', before: '', pullRequestBase: 'bbb' },
      never,
    ),
  ).toEqual({ base: 'bbb' });
});

test('a push without before is refused, and so is a pull request without a base', () => {
  expect(coreLayersBase({ ...event, before: '' }, never)).toEqual({
    refusal: "The push has no 'before' commit: nothing to compare",
  });
  expect(coreLayersBase({ ...event, event: 'pull_request' }, never)).toHaveProperty('refusal');
});

test('a new branch or tag (before all zeros) takes the merge base with the default branch', () => {
  for (const ref of ['refs/heads/feature', 'refs/tags/v1.0.0'])
    expect(coreLayersBase({ ...event, ref, before: zeros }, () => 'ccc')).toEqual({ base: 'ccc' });
});

test('a first push to main and an unresolvable merge base are refused with their cause', () => {
  expect(coreLayersBase({ ...event, before: zeros }, never)).toEqual({
    refusal: 'First push to main has no commit before it: nothing compared',
  });
  const tag = { ...event, ref: 'refs/tags/v1', before: zeros };
  expect(coreLayersBase(tag, () => undefined)).toHaveProperty('refusal');
  expect(coreLayersBase(tag, () => '')).toHaveProperty('refusal');
});

test('an event of any other kind is refused', () => {
  expect(coreLayersBase({ ...event, event: 'merge_group' }, never)).toEqual({
    refusal: 'The merge_group event has no base for the core layers',
  });
});

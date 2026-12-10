import { expect, test } from 'vitest';
import { packageCategories } from '../src/categories/package-categories.ts';
import { checkCategories } from '../src/checks/check-categories.ts';
import { repositoryRoot } from './support/repository-root.ts';
import { tempRoot } from './support/temp-root.ts';

const manifests = (names: readonly string[]): Record<string, string> =>
  Object.fromEntries(names.map((name) => [`packages/${name}/package.json`, '{}']));

test('every package directory of the repository has one category', () => {
  expect(checkCategories(repositoryRoot)).toEqual([]);
});

test('a package without a category is reported', () => {
  const root = tempRoot(manifests([...Object.keys(packageCategories), 'extra']));
  expect(checkCategories(root)).toEqual([{ file: 'packages/extra', message: 'no category' }]);
});

test('a category that names a missing package is reported', () => {
  const root = tempRoot(
    manifests(Object.keys(packageCategories).filter((name) => name !== 'core')),
  );
  expect(checkCategories(root).map((problem) => problem.message)).toEqual([
    'category names a missing package core',
  ]);
});

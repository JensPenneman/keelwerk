import type { ChangelogRelease } from './changelog-release.ts';

const headings = [
  /^## \[(\d+\.\d+\.\d+)\]\([^)]*\) \((\d{4}-\d{2}-\d{2})\)/,
  /^## (\d+\.\d+\.\d+) \((\d{4}-\d{2}-\d{2})\)/,
];

function parts(version: string): readonly number[] {
  return version.split('.').map(Number);
}

/** The release headings of a changelog in both forms release-please writes, newest first. */
export function changelogReleases(changelog: string): readonly ChangelogRelease[] {
  const releases: ChangelogRelease[] = [];
  changelog.split('\n').forEach((text, index) => {
    for (const heading of headings) {
      const match = heading.exec(text);
      if (match?.[1] !== undefined && match[2] !== undefined) {
        releases.push({ version: match[1], date: match[2], line: index + 1 });
        break;
      }
    }
  });
  return releases.sort((left, right) => {
    const a = parts(left.version);
    const b = parts(right.version);
    return (b[0] ?? 0) - (a[0] ?? 0) || (b[1] ?? 0) - (a[1] ?? 0) || (b[2] ?? 0) - (a[2] ?? 0);
  });
}

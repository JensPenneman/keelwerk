import { existsSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { categoryStyles } from '../categories/category-styles.ts';
import type { PackageCategory } from '../categories/package-category.ts';
import type { DocsProblem } from '../docs-problem.ts';
import { routeOf } from '../pages/route-of.ts';
import { changelogReleases } from './changelog-releases.ts';
import type { JoinedEntry, JoinedRoadmap } from './joined-roadmap.ts';
import type { RoadmapData, RoadmapEntry } from './roadmap-data.ts';

const dataFile = 'docs/roadmap/roadmap.json';
const schemaFile = 'docs/roadmap/roadmap.schema.json';
const changelogFile = 'CHANGELOG.md';

function dayStart(value: string): string {
  return value.length === 7 ? `${value}-01` : value;
}

function dayEnd(value: string): string {
  return value.length === 7 ? `${value}-31` : value;
}

function routeOfPage(page: string): string {
  const hashAt = page.indexOf('#');
  const locator = hashAt < 0 ? page : page.slice(0, hashAt);
  const route = routeOf(posix.normalize(posix.join('docs/roadmap', locator)));
  return hashAt < 0 ? route : `${route}${page.slice(hashAt)}`;
}

/**
 * Reads `docs/roadmap/roadmap.json`, checks it against `roadmap.schema.json` (draft 2020-12) and the
 * rules below, and joins it with CHANGELOG.md. A built entry names the release that holds it (and
 * takes that heading's date), has no window; an entry in progress or planned has no release; a window
 * does not end before it starts; ids are unique over both lists; a source is `path:line` of an
 * existing line, or `ruling YYYY-MM-DD` on an entry with a window. The roadmap is absent when a
 * problem was found.
 */
export function readRoadmap(root: string): {
  readonly roadmap?: JoinedRoadmap;
  readonly problems: readonly DocsProblem[];
} {
  const problems: DocsProblem[] = [];
  const dataPath = join(root, dataFile);
  const schemaPath = join(root, schemaFile);
  if (!existsSync(dataPath) || !existsSync(schemaPath) || !existsSync(join(root, changelogFile))) {
    for (const [file, path] of [
      [dataFile, dataPath],
      [schemaFile, schemaPath],
      [changelogFile, join(root, changelogFile)],
    ] as const) {
      if (!existsSync(path)) {
        problems.push({ file, message: 'is missing' });
      }
    }
    return { problems };
  }
  const text = readFileSync(dataPath, 'utf8');
  const lineOfId = (id: unknown): number | undefined => {
    const index = text.split('\n').findIndex((line) => line.includes(`"id": "${String(id)}"`));
    return index < 0 ? undefined : index + 1;
  };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (error) {
    return { problems: [{ file: dataFile, message: `is not valid JSON: ${String(error)}` }] };
  }
  const validate = new Ajv2020({ allErrors: true }).compile(
    JSON.parse(readFileSync(schemaPath, 'utf8')),
  );
  if (!validate(data)) {
    for (const error of validate.errors ?? []) {
      const entry = /^\/(?:milestones|items)\/(\d+)/.exec(error.instancePath);
      const list = error.instancePath.startsWith('/milestones') ? 'milestones' : 'items';
      const id =
        entry === null
          ? undefined
          : (data as Record<string, { id?: unknown }[]>)[list]?.[Number(entry[1])]?.id;
      const line = id === undefined ? undefined : lineOfId(id);
      problems.push({
        file: dataFile,
        ...(line === undefined ? {} : { line }),
        message: `${error.instancePath === '' ? 'the file' : error.instancePath} ${error.message ?? 'is invalid'}`,
      });
    }
    return { problems };
  }
  const { milestones, items } = data as RoadmapData;
  const releases = changelogReleases(readFileSync(join(root, changelogFile), 'utf8'));
  const seen = new Set<string>();
  const check = (entry: RoadmapEntry): void => {
    const problem = (message: string): void => {
      const line = lineOfId(entry.id);
      problems.push({
        file: dataFile,
        ...(line === undefined ? {} : { line }),
        message: `${entry.id}: ${message}`,
      });
    };
    if (seen.has(entry.id)) {
      problem('the id is used twice');
    }
    seen.add(entry.id);
    if (entry.status === 'built') {
      if (entry.release === undefined) {
        problem('a built entry names its release');
      } else if (!releases.some((release) => release.version === entry.release)) {
        problem(`release ${entry.release} is no heading of ${changelogFile}`);
      }
      if (entry.window !== undefined) {
        problem('a built entry has no window');
      }
    } else if (entry.release !== undefined) {
      problem('only a built entry has a release');
    }
    const { from, to } = entry.window ?? {};
    if (from !== undefined && to !== undefined && dayStart(from) > dayEnd(to)) {
      problem('the window ends before it starts');
    }
    const ruling = /^ruling \d{4}-\d{2}-\d{2}$/.test(entry.source);
    if (ruling) {
      if (entry.window === undefined) {
        problem('a ruling is the source of an entry with a window only');
      }
      return;
    }
    const [path = '', number = '0'] = entry.source.split(':');
    const sourcePath = join(root, path);
    if (!existsSync(sourcePath)) {
      problem(`the source ${entry.source} names a file that does not exist`);
    } else if (
      readFileSync(sourcePath, 'utf8').replace(/\n$/, '').split('\n').length < Number(number)
    ) {
      problem(`the source ${entry.source} names a line the file does not have`);
    }
  };
  for (const entry of [...milestones, ...items]) {
    check(entry);
  }
  if (problems.length > 0) {
    return { problems };
  }
  const join_ = <Entry extends RoadmapEntry>(entry: Entry): JoinedEntry => {
    const date = releases.find((release) => release.version === entry.release)?.date;
    return {
      ...entry,
      ...(date === undefined ? {} : { date }),
      route: routeOfPage(entry.page),
    };
  };
  return {
    roadmap: {
      releases,
      milestones: milestones.map(join_),
      items: items.map(join_),
      categories: (Object.keys(categoryStyles) as PackageCategory[]).map((id) => ({
        id,
        style: categoryStyles[id],
      })),
    },
    problems,
  };
}

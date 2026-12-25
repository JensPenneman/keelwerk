import type { ApiVersions } from '../dsl/define-api-versions.ts';
import type { Registry } from '../registry/registry.ts';
import { applyVersionChanges } from './apply-version-changes.ts';

/**
 * The fields, as `<entity>.<field>`, that a change an API version lacks renames, adds or declares in
 * another way: a row of that version does not carry them as the newest version does.
 */
export function changedFields(
  registry: Registry,
  api: ApiVersions | null | undefined,
  apiVersion: string,
): ReadonlySet<string> {
  const { lacking } = applyVersionChanges({ registry, api, apiVersion });
  return new Set(
    lacking.flatMap(({ surface }) =>
      surface.flatMap(({ entity, field }) =>
        entity === undefined || field === undefined ? [] : [`${entity}.${field}`],
      ),
    ),
  );
}

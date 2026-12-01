import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { publishOrder } from './publish-order.ts';

interface Packument {
  readonly version?: string;
  readonly _npmUser?: {
    readonly name?: string;
    readonly approver?: { readonly name?: string };
    readonly trustedPublisher?: { readonly id?: string; readonly oidcConfigId?: string };
  };
  readonly dist?: {
    readonly attestations?: { readonly provenance?: { readonly predicateType?: string } };
  };
}

async function main(version: string | undefined): Promise<number> {
  const root = fileURLToPath(new URL('..', import.meta.url));
  let failed = false;
  for (const { name } of publishOrder(root)) {
    const problems = await trustedPublishProblems(name, version);
    failed ||= problems.length > 0;
    process.stdout.write(`${name}: ${problems.length === 0 ? 'ok' : problems.join('; ')}\n`);
  }
  return failed ? 1 : 0;
}

if (import.meta.main) process.exitCode = await main(process.argv[2]);

/** The name as one segment of the registry's path: every slash and every other character that needs it is encoded, the scope's `@` is not. */
function registryPath(name: string): string {
  return name
    .split('/')
    .map((part, index) =>
      index === 0 && part.startsWith('@')
        ? `@${encodeURIComponent(part.slice(1))}`
        : encodeURIComponent(part),
    )
    .join('%2f');
}

/**
 * What is missing in the public record of `name` at `version` (the latest when none is given) for a
 * version that came through the pipeline: published by GitHub Actions through a trusted publisher,
 * approved by a person, with provenance. Reads the public registry with no credential; empty when all
 * is there.
 */
export async function trustedPublishProblems(
  name: string,
  version?: string,
  get: typeof fetch = fetch,
): Promise<string[]> {
  const url = `https://registry.npmjs.org/${registryPath(name)}/${version ?? 'latest'}`;
  let record: Packument;
  try {
    const response = await get(url, { credentials: 'omit' });
    if (!response.ok) {
      return [`${response.status === 404 ? 'not public' : `status ${response.status}`}: ${url}`];
    }
    record = (await response.json()) as Packument;
  } catch (error) {
    return [`cannot read ${url}: ${error instanceof Error ? error.message : String(error)}`];
  }
  const user = record._npmUser;
  const problems: string[] = [];
  if (version !== undefined && record.version !== version) {
    problems.push(`the record is of ${record.version}`);
  }
  if (user?.name !== 'GitHub Actions') {
    problems.push(`published by ${user?.name ?? 'nobody'}, not GitHub Actions`);
  }
  if (user?.trustedPublisher?.id !== 'github' || user.trustedPublisher.oidcConfigId === undefined) {
    problems.push('no trusted publisher mark');
  }
  if (user?.approver?.name === undefined) problems.push('no approver');
  const provenance = record.dist?.attestations?.provenance?.predicateType;
  if (provenance !== 'https://slsa.dev/provenance/v1') problems.push('no provenance');
  return problems;
}

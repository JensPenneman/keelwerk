/** A stage id as npm prints it. */
export const uuid = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i;

/** The stage id of `version` in the output of `npm stage list <name> --json`, when it names one. */
export function stageIdOf(output: string, version: string): string | undefined {
  const search = (value: unknown): string | undefined => {
    if (Array.isArray(value)) {
      for (const item of value) {
        const found = search(item);
        if (found !== undefined) return found;
      }
      return undefined;
    }
    if (typeof value !== 'object' || value === null) return undefined;
    const record = value as Record<string, unknown>;
    if (record.version === version) {
      const own = JSON.stringify(record).match(uuid);
      if (own !== null) return own[0];
    }
    for (const inner of Object.values(record)) {
      const found = search(inner);
      if (found !== undefined) return found;
    }
    return undefined;
  };
  try {
    return search(JSON.parse(output));
  } catch {
    return undefined;
  }
}

import { readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Every `.md` and `.mdx` file under `root` as a path with forward slashes, sorted; the walk skips
 * `node_modules`, `dist` and every name that starts with a dot.
 */
export function walkMarkdown(root: string): readonly string[] {
  const found: string[] = [];
  const visit = (relative: string): void => {
    const entries = readdirSync(join(root, relative), { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') {
        continue;
      }
      const path = relative === '' ? entry.name : `${relative}/${entry.name}`;
      if (entry.isDirectory()) {
        visit(path);
      } else if (entry.isFile() && /\.mdx?$/.test(entry.name)) {
        found.push(path);
      }
    }
  };
  visit('');
  return found.sort();
}

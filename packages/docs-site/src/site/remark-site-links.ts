import { realpathSync } from 'node:fs';
import { dirname, posix, relative } from 'node:path';
import type { Nodes, Root } from 'mdast';
import type { SitePage } from '../pages/site-page.ts';

const scheme = /^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#)/i;
const clickLine = /^(\s*click\s+\S+\s+(?:href\s+)?")([^"]+)(")/;

/**
 * A remark plugin for the site: it rewrites the relative links that Rspress left as written and the
 * click targets of Mermaid blocks. The README of the root becomes `/`, a site page its route (with
 * its anchor), any other file of the repository its view on GitHub. Images are not touched: Rspress
 * bundles every relative inline image into the site before this plugin runs, and the content check
 * refuses the forms it does not bundle.
 */
export function remarkSiteLinks(options: {
  readonly root: string;
  readonly pages: readonly SitePage[];
  readonly repositoryUrl: string;
}): (tree: Root, file: { readonly path: string }) => void {
  const routes = new Map(options.pages.map((page) => [page.path, page.route]));
  // Rspress reports the real path of a file; a root behind a symbolic link (a temporary directory on macOS) is resolved the same way.
  let root = options.root;
  try {
    root = realpathSync(options.root);
  } catch {
    // A root that does not exist stays as given: the paths are only compared as text.
  }
  return (tree, file) => {
    const base = dirname(relative(root, file.path));
    const rewrite = (target: string): string => {
      if (scheme.test(target) || target === '') {
        return target;
      }
      const hashAt = target.indexOf('#');
      const locator = hashAt < 0 ? target : target.slice(0, hashAt);
      const hash = hashAt < 0 ? '' : target.slice(hashAt);
      const path = posix.normalize(posix.join(base, locator.split('?')[0] ?? ''));
      if (path === 'README.md') {
        return `/${hash}`;
      }
      const route = routes.get(path);
      return route === undefined
        ? `${options.repositoryUrl}/blob/main/${path}${hash}`
        : `${route}${hash}`;
    };
    const visit = (node: Nodes): void => {
      if (node.type === 'definition' || node.type === 'link') {
        node.url = rewrite(node.url);
      } else if (node.type === 'code' && node.lang === 'mermaid') {
        node.value = node.value
          .split('\n')
          .map((line) =>
            line.replace(
              clickLine,
              (_whole, head: string, target: string, tail: string) =>
                `${head}${rewrite(target)}${tail}`,
            ),
          )
          .join('\n');
      }
      if ('children' in node) {
        for (const child of node.children as readonly Nodes[]) {
          visit(child);
        }
      }
    };
    visit(tree);
  };
}

/** The route of a Markdown file: the README of the root is `/`, every other file keeps its path without `.md`. */
export function routeOf(path: string): string {
  if (path === 'README.md') {
    return '/';
  }
  const route = `/${path.replace(/\.md$/, '')}`;
  return route.endsWith('/index') ? route.slice(0, -'index'.length) : route;
}

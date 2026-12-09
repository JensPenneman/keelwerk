/** The text of the first level-one heading outside a code fence, or the file name without its extension. */
export function pageTitle(source: string, path: string): string {
  let fence: string | undefined;
  for (const line of source.split('\n')) {
    const opener = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (opener !== undefined) {
      if (fence === undefined) {
        fence = opener;
      } else if (opener.startsWith(fence)) {
        fence = undefined;
      }
      continue;
    }
    const heading = fence === undefined ? /^# +(.+?)(?: +#+)? *$/.exec(line)?.[1] : undefined;
    if (heading !== undefined) {
      return heading;
    }
  }
  return (path.split('/').pop() ?? path).replace(/\.mdx?$/, '');
}

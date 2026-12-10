const markerPair = /^(<!-- roadmap:start[^\n]*-->)\n[\s\S]*?\n?(<!-- roadmap:end -->)$/m;

/**
 * Puts `block` between the roadmap markers of a page; everything between them is replaced. Throws an
 * Error when the page does not hold exactly one pair of markers.
 */
export function replaceRoadmapBlock(markdown: string, block: string): string {
  const starts = markdown.match(/^<!-- roadmap:start[^\n]*-->$/gm)?.length ?? 0;
  const ends = markdown.match(/^<!-- roadmap:end -->$/gm)?.length ?? 0;
  if (starts !== 1 || ends !== 1 || !markerPair.test(markdown)) {
    throw new Error('docs/roadmap/README.md: expected one pair of roadmap markers');
  }
  return markdown.replace(
    markerPair,
    (_whole, start: string, end: string) => `${start}\n${block}\n${end}`,
  );
}

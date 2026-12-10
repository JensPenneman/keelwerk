/**
 * HTML elements the browser would load something for; the HTML parser also turns `<image>` into
 * `<img>`.
 */
const loadingTag =
  /<\s*(?:img|image|picture|source|video|audio|iframe|object|embed|input|svg|link|style)\b/i;
/**
 * Any tag with an attribute: a presentation attribute (`background`, `style`, `srcset`, `poster`)
 * loads too. The attribute list may run over several lines.
 */
const tagWithAttribute = /<\s*[a-z][\w-]*\b[^>]*=/i;
/** The schemes that load; the HTML parser also reads `http:host` (no slashes) as a host. */
const loadingScheme = /\b(?:https?|ftp|wss?):/i;
const loadingPatterns: readonly RegExp[] = [
  loadingTag,
  tagWithAttribute,
  loadingScheme,
  /\/\//,
  /\\/,
  /url\s*\(/i,
];

/**
 * Where the text, drawn as HTML in the visitor's browser, first could make that browser load a file
 * from another origin, or `undefined`: a tag of the loading list, any tag that carries an attribute
 * (also across lines), a URL scheme that loads, `//`, a backslash (the HTML parser reads `\\host` as
 * a host) or `url(`. Only bare tags such as `<br>`, `<b>` and `<i>` are left.
 */
export function loadOffset(text: string): number | undefined {
  const offsets = loadingPatterns.map((pattern) => text.search(pattern)).filter((at) => at >= 0);
  return offsets.length === 0 ? undefined : Math.min(...offsets);
}

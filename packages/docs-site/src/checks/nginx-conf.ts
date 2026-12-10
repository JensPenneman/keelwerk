/** Words, quoted strings and the three punctuation marks; comments are dropped. */
function tokens(text: string): readonly string[] {
  const found: string[] = [];
  let word = '';
  const flush = (): void => {
    if (word !== '') {
      found.push(word);
      word = '';
    }
  };
  for (let at = 0; at < text.length; at += 1) {
    const char = text.charAt(at);
    if (char === '"' || char === "'") {
      flush();
      const end = text.indexOf(char, at + 1);
      const close = end < 0 ? text.length : end;
      found.push(`"${text.slice(at + 1, close)}`);
      at = close;
    } else if (char === '#') {
      flush();
      const end = text.indexOf('\n', at);
      at = end < 0 ? text.length : end;
    } else if (char === ';' || char === '{' || char === '}') {
      flush();
      found.push(char);
    } else if (/\s/.test(char)) {
      flush();
    } else {
      word += char;
    }
  }
  flush();
  return found;
}

/** One directive of an nginx configuration and the blocks it sits in, outermost first. */
export interface NginxDirective {
  readonly name: string;
  readonly args: readonly string[];
  readonly context: readonly string[];
}

/**
 * The directives of an nginx configuration with the blocks around each; a block is listed too, by
 * its opening words, in the context it sits in. A block is named by the
 * words before its `{` (`location /`, `server`, `map $uri $x`); the context holds the first word
 * of each. A quoted word keeps its text without the quotes.
 */
export function readNginxConf(text: string): readonly NginxDirective[] {
  const directives: NginxDirective[] = [];
  const context: string[] = [];
  let words: string[] = [];
  const unquoted = (word: string): string => (word.startsWith('"') ? word.slice(1) : word);
  for (const token of tokens(text)) {
    if (token === '{') {
      const [name, ...args] = words.map(unquoted);
      directives.push({ name: name ?? '', args, context: [...context] });
      context.push(unquoted(words[0] ?? ''));
      words = [];
    } else if (token === '}') {
      context.pop();
      words = [];
    } else if (token === ';') {
      const [name, ...args] = words.map(unquoted);
      if (name !== undefined) {
        directives.push({ name, args, context: [...context] });
      }
      words = [];
    } else {
      words.push(token);
    }
  }
  return directives;
}

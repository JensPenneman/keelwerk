const isBreak = (char: string | undefined): boolean =>
  char !== undefined && '\n\r\u2028\u2029'.includes(char);

/** The first position at or after `from` that is not white space. */
function afterSpace(text: string, from: number): number {
  let at = from;
  while (at < text.length && text.charAt(at).trim() === '') at++;
  return at;
}

/** A string of plain characters that opens at `open` and closes on its own line: its value, or none; `end` is where the reading stopped. */
function quoted(text: string, open: number): { value?: string; end: number } {
  let at = open + 1;
  while (at < text.length && !'"\\\n'.includes(text.charAt(at))) at++;
  return text.charAt(at) === '"' ? { value: text.slice(open + 1, at), end: at + 1 } : { end: at };
}

/** The strings of a JSON list whose `[` stands just before `from`, or none when it is no such list; `end` is where the reading stopped. */
function listAt(text: string, from: number): { values?: string[]; end: number } {
  const values: string[] = [];
  let at = afterSpace(text, from);
  if (text[at] === ']') return { values, end: at + 1 };
  for (;;) {
    if (text[at] !== '"') return { end: at };
    const item = quoted(text, at);
    if (item.value === undefined) return { end: item.end };
    values.push(item.value);
    at = afterSpace(text, item.end);
    if (text[at] === ']') return { values, end: at + 1 };
    if (text[at] !== ',') return { end: at };
    at = afterSpace(text, at + 1);
  }
}

/**
 * The versions in npm's answer, wherever in the output: a list of strings, or one string alone on its
 * line; a notice or a warning beside it is not read. `undefined` without an answer. The text is read once
 * from left to right and every character is looked at a bounded number of times, so the work grows in a
 * straight line with its length. What a list that fails to finish has read is not read again: a bracket
 * inside it is not the start of another answer.
 */
function versionsIn(text: string): string[] | undefined {
  let at = 0;
  while (at < text.length) {
    if (text[at] === '[') {
      const list = listAt(text, at + 1);
      if (list.values !== undefined) return list.values;
      at = list.end;
    } else if (text[at] === '"' && (at === 0 || isBreak(text[at - 1]))) {
      const line = quoted(text, at);
      if (line.value !== undefined && (line.end === text.length || isBreak(text[line.end]))) {
        return [line.value];
      }
      at++;
    } else {
      at++;
    }
  }
  return undefined;
}

/** Whether npm's verbose answer says it traded the job's identity for a short-lived token. */
export function exchanged(output: string): boolean {
  return /\boidc Successfully retrieved and set token\b/.test(output);
}

/** Whether the registry's list of versions (`npm view <name> versions --json`) holds no release: a 404, or pre-releases only. */
export function unreleased(output: string): boolean {
  if (output.includes('E404')) return true;
  const answer = versionsIn(output);
  return answer?.every((version) => version.includes('-')) === true;
}

/** The first line of npm's answer that speaks of the exchange, for a message that says why there was none. */
export function oidcLine(output: string): string {
  return (
    output
      .split('\n')
      .find((line) => /\boidc\b/.test(line))
      ?.trim() ?? 'npm printed no oidc line'
  );
}

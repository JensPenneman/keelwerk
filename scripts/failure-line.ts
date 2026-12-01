const pointer = /^npm error (?:A complete log|Log files were not written|You can rerun)/;

/**
 * What npm's answer says went wrong, on one line: its `npm error code` line joined by ' / ' to the
 * next `npm error` line; else the first `npm error` line; else the last line; else 'no output'. The
 * pointer to a log on the runner is never taken.
 */
export function failureLine(output: string): string {
  const lines = output
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
  const errors = lines.filter((line) => /^npm error\s+\S/.test(line) && !pointer.test(line));
  const code = errors.findIndex((line) => /^npm error code\b/.test(line));
  if (code !== -1) return errors.slice(code, code + 2).join(' / ');
  return errors[0] ?? lines.at(-1) ?? 'no output';
}

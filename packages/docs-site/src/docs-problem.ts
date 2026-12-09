/** One finding of a documentation check, printed as `file:line: message`. */
export interface DocsProblem {
  readonly file: string;
  readonly line?: number;
  readonly message: string;
}

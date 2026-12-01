// biome-ignore-all lint/suspicious/noControlCharactersInRegex: the escape and control characters are the point
const escapes =
  /\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b\[[0-?]*[ -/]*[@-~]|\x1b[@-_]|\^\[\[[0-9;]*m/g;
const controls = /[\x00-\x08\x0b-\x1f\x7f-\x9f]/g;
const sensitiveName =
  /TOKEN|SECRET|PASSWORD|PASSPHRASE|CREDENTIAL|KEY|_AUTH|_PASS$|(?:^|_)PAT(?:_|$)|ACTIONS_\w*URL/i;

/** In this order: a key that names a secret keeps the key; a credential word, a URL's user, query and login path, a token's own prefix and a dotted triple. */
const shapes: readonly (readonly [RegExp, string])[] = [
  [
    /\b([\w-]*(?:authorization|cookie|token|secret|passw(?:or)?d|passphrase|credential|api[-_]?key|otp)[\w-]*(?:\\?["'])?[ \t]*[:=][ \t]*).*/gi,
    '$1***',
  ],
  [/\b(passw(?:or)?d|passphrase)[ \t]+[^\s"',;]+/gi, '$1 ***'],
  [/\b(?:bearer|basic)[ \t]+[^\s"',;]+/gi, '***'],
  [/(\/\/)[^\s/@]+@/g, '$1***@'],
  [/(https?:\/\/[^\s?#"']*)[?#][^\s"']*/gi, '$1?***'],
  [/(\/(?:auth|login|sso|session)\/)[^\s"']+/gi, '$1***'],
  [/\b(?:npms?|gh[opsur]|github_pat)_\w{16,}/gi, '***'],
  [/[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}/g, '***'],
];

/**
 * npm's whole answer with every secret taken out, so that it can go to a log. Removes escape and
 * control characters first (a colour code inside a value cannot split it), then the exact values,
 * raw and URI-encoded, of the environment variables that carry secrets, then every shape in `shapes`.
 */
export function maskSecrets(
  text: string,
  env: Readonly<Record<string, string | undefined>>,
): string {
  let masked = text.replace(escapes, '').replace(controls, '');
  const values = Object.entries(env)
    .filter(([name, value]) => sensitiveName.test(name) && (value?.length ?? 0) >= 8)
    .flatMap(([, value]) => [value ?? '', encodeURIComponent(value ?? '')]);
  for (const value of [...new Set(values)].sort((a, b) => b.length - a.length)) {
    masked = masked.split(value).join('***');
  }
  for (const [shape, replacement] of shapes) masked = masked.replace(shape, replacement);
  return masked;
}

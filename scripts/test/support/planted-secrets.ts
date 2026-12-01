const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const esc = String.fromCharCode(27);

/** One planted secret as a line of npm's answer: the text, and the pieces of it that must never be printed. */
interface Shape {
  readonly text: string;
  readonly pieces: readonly string[];
}

/** The same shape put into one of the places a secret can turn up in npm's answer. */
const contexts: readonly ((shape: Shape) => string)[] = [
  (shape) => shape.text,
  (shape) => `the registry said ${shape.text} and went on`,
  (shape) => `npm notice ${shape.text}`,
  (shape) => `npm http fetch GET 200 ${shape.text} 12ms`,
  (shape) => `npm verbose oidc Failed token exchange request with body message: ${shape.text}`,
  (shape) => `${esc}[31m${shape.text}${esc}[0m`,
  (shape) => insideValue(shape, `${esc}[1m`),
  (shape) => insideValue(shape, '\r'),
  // npm's caret text for an escape code, as a log shows it.
  (shape) => insideValue(shape, '^[[1m'),
];

function insideValue(shape: Shape, mark: string): string {
  const at = shape.text.indexOf(shape.pieces[0] ?? '') + 6;
  return `${shape.text.slice(0, at)}${mark}${shape.text.slice(at)}`;
}

/** A seeded generator (mulberry32): the same seed gives the same secrets, and no secret is a literal. */
function generator(seed: number): (length: number) => string {
  let state = seed;
  const next = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
  return (length) =>
    Array.from({ length }, () => alphabet[Math.floor(next() * alphabet.length)]).join('');
}

/** The environment variables that carry secrets and the shapes that npm could print them in. */
export interface Planted {
  readonly env: Readonly<Record<string, string>>;
  readonly shapes: readonly Shape[];
}

/** Every shape of a secret that the release can meet, with cores made from `seed`. */
export function planted(seed: number): Planted {
  const make = generator(seed);
  const one = (text: (core: string) => string, length = 36): Shape => {
    const core = make(length);
    return { text: text(core), pieces: [core] };
  };
  const jwt = [make(24), make(40), make(43)] as const;
  const env = Object.fromEntries([
    ['NODE_AUTH_TOKEN', `${make(20)}+/${make(16)}=`],
    ['ACTIONS_ID_TOKEN_REQUEST_TOKEN', `${make(18)} ${make(14)}!`],
    ['DEPLOY_KEY', make(24)],
    ['CI_PAT', make(24)],
    ['SIGNING_CREDENTIAL', make(24)],
    ['GPG_PASSPHRASE', make(24)],
    ['DB_PASS', make(24)],
    [
      'ACTIONS_ID_TOKEN_REQUEST_URL',
      `https://pipelines.example.test/${make(20)}/idtoken?api-version=2.0&x=${make(16)}`,
    ],
  ]);
  const ofEnv = Object.values(env).flatMap((value) => {
    const pieces = value.match(/[A-Za-z0-9]{12,}/g) ?? [];
    return [value, encodeURIComponent(value)].map((text) => ({ text, pieces }));
  });
  return {
    env,
    shapes: [
      one((core) => `npm_${core}`),
      one((core) => `npms_${core}`),
      one((core) => `ghs_${core}`),
      one((core) => `github_pat_${core}`, 40),
      { text: `eyJ${jwt[0]}.${jwt[1]}.${jwt[2]}`, pieces: jwt },
      one((core) => `authorization: Bearer ${core}`),
      one((core) => `Authorization: Basic ${core}`, 24),
      one((core) => `cookie: sid=${core}`),
      one((core) => `set-cookie: sid=${core}; Path=/`),
      one((core) => `npm-otp: ${core}`, 16),
      one((core) => `x-github-token: ${core}`),
      one((core) => `'x-github-token': '${core}'`),
      one((core) => `'authorization': 'token ${core}'`),
      one((core) => `{\\"token\\":\\"${core}\\"}`),
      one((core) => `password ${core}`),
      one((core) => `api_key=${core}`),
      one((core) => `x-api-key: ${core}`),
      one((core) => `{"authToken": "${core}"}`),
      one((core) => `//registry.npmjs.org/:_authToken=${core}`),
      one((core) => `https://user:${core}@registry.npmjs.org/`),
      one((core) => `https://registry.npmjs.org/-/x?token=${core}`),
      one((core) => `https://www.npmjs.com/auth/cli/${core}`),
      one((core) => `https://www.npmjs.com/login?next=/login/cli/${core}`),
      ...ofEnv,
    ],
  };
}

/** One answer with every shape in every context, the last line without a newline at its end. */
export function answerOf(shapes: readonly Shape[]): string {
  return shapes.flatMap((shape) => contexts.map((context) => context(shape))).join('\n');
}

/** The pieces of the secrets that appear in `text`, as windows of 12 characters. */
export function leaks(text: string, shapes: readonly Shape[]): string[] {
  const found: string[] = [];
  for (const piece of shapes.flatMap((shape) => shape.pieces)) {
    for (let at = 0; at + 12 <= piece.length; at += 1) {
      const window = piece.slice(at, at + 12);
      if (text.includes(window)) found.push(window);
    }
  }
  return found;
}

/** `text` as the planted answer would show it without escape codes and carriage returns. */
export function plain(text: string): string {
  return text.replaceAll(new RegExp(`${esc}\\[[0-9;]*m`, 'g'), '').replaceAll('\r', '');
}

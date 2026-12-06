/** The COSE algorithms a passkey may use: EdDSA (-8), ES256 (-7) and RS256 (-257). */
export type PasskeyAlgorithm = -8 | -7 | -257;

/** The algorithms the server offers to an authenticator, in order of preference. */
export const passkeyAlgorithms: readonly PasskeyAlgorithm[] = [-8, -7, -257];

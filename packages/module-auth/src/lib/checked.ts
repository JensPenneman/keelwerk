/** A refusal: the check that failed. */
interface Refused {
  readonly ok: false;
  readonly check: PasskeyCheck;
}

/**
 * The names of the checks a passkey ceremony can fail, fixed so a log line and a test name the same
 * thing. They are never shown to the caller, who sees one answer for all of them.
 */
export type PasskeyCheck =
  | 'clientData'
  | 'clientData.type'
  | 'challenge'
  | 'origin'
  | 'crossOrigin'
  | 'topOrigin'
  | 'authData'
  | 'rpIdHash'
  | 'flags.up'
  | 'flags.uv'
  | 'flags.bs'
  | 'flags.at'
  | 'credentialId'
  | 'cose'
  | 'algorithm'
  | 'attestation'
  | 'duplicate'
  | 'cbor'
  | 'encoding'
  | 'tooMany'
  | 'userHandle'
  | 'flags.be'
  | 'signature'
  | 'counter';

/** What every passkey parser and check answers: a value or the name of the failed check; never a throw. */
export type Checked<T> = { readonly ok: true; readonly value: T } | Refused;

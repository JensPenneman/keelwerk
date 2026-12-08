import type { Checked } from './checked.ts';
import { decodePasskeyMember } from './decode-passkey-member.ts';

const maxIdLength = 1366;
const maxClientDataLength = 4096;
const maxAuthDataLength = 2048;
const maxSignatureLength = 1024;
const maxUserHandleLength = 88;

/** A browser's answer to a sign-in, reduced to what is read (WebAuthn's JSON form). */
export interface AssertionCredential {
  readonly id: string;
  readonly rawId: string;
  readonly type: string;
  readonly response: {
    // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
    readonly clientDataJSON: string;
    readonly authenticatorData: string;
    readonly signature: string;
    readonly userHandle?: string | undefined;
  };
}

/** The members of an assertion as bytes; `rawId` and `userHandle` stay text, checked to be their one text form. */
export interface Assertion {
  readonly rawId: string;
  readonly clientData: Uint8Array;
  readonly authData: Uint8Array;
  readonly signature: Uint8Array;
  readonly userHandle: string | undefined;
}

/**
 * The shape check of a sign-in answer (WebAuthn 7.2 step 5 onwards): the type is `public-key`, every
 * member decodes in its one text form within its size limit, and `id` equals `rawId`. Refused as
 * `encoding` or `credentialId`; nothing throws.
 */
export function readAssertion(credential: AssertionCredential): Checked<Assertion> {
  const { response } = credential;
  if (credential.type !== 'public-key') return { ok: false, check: 'encoding' };
  const rawId = decodePasskeyMember(credential.rawId, maxIdLength);
  const clientData = decodePasskeyMember(response.clientDataJSON, maxClientDataLength);
  const authData = decodePasskeyMember(response.authenticatorData, maxAuthDataLength);
  const signature = decodePasskeyMember(response.signature, maxSignatureLength);
  const userHandle =
    response.userHandle === undefined
      ? undefined
      : decodePasskeyMember(response.userHandle, maxUserHandleLength);
  if (!rawId.ok) return rawId;
  if (!clientData.ok) return clientData;
  if (!authData.ok) return authData;
  if (!signature.ok) return signature;
  if (userHandle !== undefined && !userHandle.ok) return userHandle;
  if (credential.id !== credential.rawId) return { ok: false, check: 'credentialId' };
  return {
    ok: true,
    value: {
      rawId: credential.rawId,
      clientData: clientData.value,
      authData: authData.value,
      signature: signature.value,
      userHandle: response.userHandle,
    },
  };
}

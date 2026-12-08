import { field, shape } from '@keelwerk/core';
import { base64urlPattern } from './base64url-pattern.ts';
import { clientExtensionResults } from './client-extension-results.ts';
import { printableAsciiPattern } from './printable-ascii-pattern.ts';

const registrationCredentialDef = shape({
  id: field.string({ maxLength: 1366, pattern: base64urlPattern }),
  rawId: field.string({ maxLength: 1366, pattern: base64urlPattern }),
  type: field.string({ maxLength: 32, pattern: printableAsciiPattern }),
  // The browser's own members, read by nothing: no extension is acted on.
  clientExtensionResults: field.json(clientExtensionResults).optional(),
  authenticatorAttachment: field
    .string({ maxLength: 32, pattern: printableAsciiPattern })
    .optional(),
  response: field.json(
    shape({
      // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
      clientDataJSON: field.string({ maxLength: 4096, pattern: base64urlPattern }),
      attestationObject: field.string({ maxLength: 16384, pattern: base64urlPattern }),
      // The convenience copies of the attestation that RegistrationResponseJSON adds; the
      // attestation object is the one source read.
      publicKey: field.string({ maxLength: 1024, pattern: base64urlPattern }).optional(),
      publicKeyAlgorithm: field.integer().optional(),
      authenticatorData: field.string({ maxLength: 16384, pattern: base64urlPattern }).optional(),
      transports: field
        .list(field.string({ maxLength: 32, pattern: printableAsciiPattern }))
        .optional(),
    }),
  ),
});

type RegistrationCredentialShapePart = typeof registrationCredentialDef;
/** A browser's answer to a registration, as the two finishes take it (WebAuthn's JSON form). */
export interface RegistrationCredentialShape extends RegistrationCredentialShapePart {}
export const registrationCredential: RegistrationCredentialShape = registrationCredentialDef;

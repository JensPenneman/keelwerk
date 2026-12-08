import { field, shape } from '@keelwerk/core';

const creationOptionsDef = shape({
  rp: field.json(shape({ id: field.string(), name: field.string() })),
  user: field.json(shape({ id: field.string() })),
  challenge: field.string(),
  pubKeyCredParams: field.list(
    field.json(shape({ type: field.enum(['public-key']), alg: field.integer() })),
  ),
  timeout: field.integer(),
  excludeCredentials: field.list(
    field.json(
      shape({
        id: field.string(),
        type: field.enum(['public-key']),
        transports: field.list(field.string()).optional(),
      }),
    ),
  ),
  authenticatorSelection: field.json(
    shape({
      residentKey: field.enum(['required']),
      requireResidentKey: field.boolean(),
      userVerification: field.enum(['required']),
    }),
  ),
  attestation: field.enum(['none']),
});

type CreationOptionsPart = typeof creationOptionsDef;
/** The browser's creation options (WebAuthn's JSON form) without the names of the person, which the app adds. */
export interface CreationOptions extends CreationOptionsPart {}
export const creationOptions: CreationOptions = creationOptionsDef;

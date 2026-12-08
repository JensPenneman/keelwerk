import { defineEntity, type EntityType, field, shape } from '@keelwerk/core';

const credentialDef = defineEntity({
  prefix: 'cred',
  dataSubject: 'subject',
  fields: {
    subject: field.subject().index(),
    kind: field.enum(['password', 'passkey']),
    identifier: field.string({ format: 'email' }).optional().personal({ normalize: 'email' }),
    verifier: field.verifier().optional(),
    label: field.string().optional().merge('lww'),
    lastUsedAt: field.instant().optional().maskable(),
    revokedAt: field.instant().optional(),
    linkPending: field.boolean().optional(),
    // The fields below are written for kind `passkey` only.
    passkeyId: field
      .string({ minLength: 1, maxLength: 1366 })
      .optional()
      .hidden()
      .personal({ normalize: 'exact' }),
    publicKey: field.string({ minLength: 1, maxLength: 2048 }).optional().hidden().personal(),
    userHandle: field.string({ minLength: 43, maxLength: 43 }).optional().hidden().personal(),
    algorithm: field.integer({ min: -257, max: -7 }).optional(),
    signCount: field.integer({ min: 0, max: 4294967295 }).optional(),
    rpId: field.string({ maxLength: 253 }).optional(),
    aaguid: field
      .string({ pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' })
      .optional(),
    transports: field
      .list(field.enum(['usb', 'nfc', 'ble', 'internal', 'hybrid', 'smart-card']))
      .optional(),
    backupEligible: field.boolean().optional(),
    backedUp: field.boolean().optional(),
    addedBy: field.enum(['session', 'link']).optional(),
    // Written by a rename only, never by a registration.
    name: field.string({ minLength: 1, maxLength: 60 }).optional().hidden().personal(),
  },
  indexes: [
    {
      fields: ['identifier'],
      unique: true,
      where: { kind: 'password', revokedAt: { isNull: true } },
    },
    { fields: ['passkeyId'], unique: true, where: { kind: 'passkey' } },
  ],
  events: {
    loggedIn: shape({ at: field.instant() }),
    revoked: shape({ at: field.instant(), reason: field.string().optional() }),
    signedUp: shape({ displayName: field.string({ maxLength: 120 }).optional() }),
  },
  evolve: {
    loggedIn: (state, event) => ({ ...state, lastUsedAt: event.at }),
    revoked: (state, event) => ({ ...state, revokedAt: event.at }),
    signedUp: (state) => state,
  },
  generated: { set: false },
});

export interface Credential extends EntityType<typeof credentialDef> {}
export const credential: Credential = credentialDef;

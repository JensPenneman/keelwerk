import { defineEntity, type EntityType, field } from '@keelwerk/core';

const ceremonyDef = defineEntity({
  prefix: 'cer',
  dataSubject: 'subject',
  fields: {
    kind: field.enum(['register', 'signIn']),
    subject: field.subject().optional().index(),
    challenge: field.string({ maxLength: 43 }),
    rpId: field.string({ maxLength: 253 }),
    userHandle: field.string({ maxLength: 43 }).optional().hidden().personal(),
    expiresAt: field.instant(),
    usedAt: field.instant().optional(),
    linkId: field.ref.own('passkeyLink').optional(),
  },
  history: 'state',
  reason: 'A ceremony is used once and lives five minutes; the credential carries the audit trail.',
  generated: {
    get: false,
    query: false,
    changes: false,
    queryChanges: false,
    set: false,
    create: false,
    history: false,
    watch: false,
  },
});

/** A passkey ceremony that was started and waits for the authenticator's answer (17.2.2). */
export interface Ceremony extends EntityType<typeof ceremonyDef> {}
export const ceremony: Ceremony = ceremonyDef;

import { defineEntity, type EntityType, field } from '@keelwerk/core';

const passkeyLinkDef = defineEntity({
  prefix: 'plnk',
  dataSubject: 'subject',
  fields: {
    subject: field.subject().index(),
    publicId: field.string().unique(),
    tokenVerifier: field.verifier(),
    expiresAt: field.instant(),
    usedAt: field.instant().optional(),
  },
  history: 'state',
  reason: 'A link is issued once and used once; the credential carries the audit trail.',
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

/** An operator's one-time link by which a person registers a passkey without a session (17.2.5). */
export interface PasskeyLink extends EntityType<typeof passkeyLinkDef> {}
export const passkeyLink: PasskeyLink = passkeyLinkDef;

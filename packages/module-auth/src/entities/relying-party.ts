import { defineEntity, type EntityType, field } from '@keelwerk/core';

const relyingPartyDef = defineEntity({
  prefix: 'rpty',
  fields: {
    slot: field.enum(['tenant']).unique(),
    rpId: field.string({ minLength: 1, maxLength: 253 }),
    name: field.string({ minLength: 1, maxLength: 64 }),
    origins: field.list(field.string({ maxLength: 300 })),
    challengeKey: field.secret().optional(),
  },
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

/** The one row per tenant that says which host and origins passkeys of this tenant belong to (17.2.2). */
export interface RelyingParty extends EntityType<typeof relyingPartyDef> {}
export const relyingParty: RelyingParty = relyingPartyDef;

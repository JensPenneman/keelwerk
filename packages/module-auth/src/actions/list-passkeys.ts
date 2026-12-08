import { defineQuery, field, shape } from '@keelwerk/core';
import { authBase } from '../base.ts';
import { livePasskeys } from '../lib/live-passkeys.ts';

/**
 * The passkeys of the signed-in person, oldest first (17.2.8): only live ones, and never the key,
 * the credential id of the authenticator, the user handle or the counter. Registration stores no
 * name, so `label` is absent until a later release sets one.
 */
const listPasskeysDef = defineQuery(authBase, {
  output: shape({
    passkeys: field.list(
      field.json(
        shape({
          credentialId: field.ref.own('credential'),
          label: field.string().optional(),
          rpId: field.string().optional(),
          aaguid: field.string().optional(),
          backupEligible: field.boolean().optional(),
          backedUp: field.boolean().optional(),
          deviceType: field.enum(['singleDevice', 'multiDevice']),
          transports: field.list(field.string()).optional(),
          addedBy: field.enum(['session', 'link']).optional(),
          createdAt: field.instant(),
          lastUsedAt: field.instant().optional(),
        }),
      ),
    ),
  }),
  principal: 'user',
  *read(_input, ctx) {
    const rows = yield* livePasskeys(ctx, ctx.principal.subject);
    const oldestFirst = [...rows].sort(
      (a, b) =>
        Temporal.Instant.compare(a.createdAt, b.createdAt) ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );
    return {
      passkeys: oldestFirst.map((row) => ({
        credentialId: row.id,
        ...(row.label === undefined ? {} : { label: row.label }),
        ...(row.rpId === undefined ? {} : { rpId: row.rpId }),
        ...(row.aaguid === undefined ? {} : { aaguid: row.aaguid }),
        ...(row.backupEligible === undefined ? {} : { backupEligible: row.backupEligible }),
        ...(row.backedUp === undefined ? {} : { backedUp: row.backedUp }),
        deviceType:
          row.backupEligible === true ? ('multiDevice' as const) : ('singleDevice' as const),
        ...(row.transports === undefined ? {} : { transports: row.transports }),
        ...(row.addedBy === undefined ? {} : { addedBy: row.addedBy }),
        createdAt: row.createdAt,
        ...(row.lastUsedAt === undefined ? {} : { lastUsedAt: row.lastUsedAt }),
      })),
    };
  },
});

type ListPasskeysPart = typeof listPasskeysDef;
/** The action's type, named once so the rules and the manifest do not repeat it. */
export interface ListPasskeys extends ListPasskeysPart {}
export const listPasskeys: ListPasskeys = listPasskeysDef;

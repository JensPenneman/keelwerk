import { defineQuery, field, shape } from '@keelwerk/core';
import { authBase } from '../base.ts';
import { linkInvalid } from '../errors/link-invalid.ts';
import { openPasskeyLink } from '../lib/open-passkey-link.ts';

/**
 * Tells the holder of a passkey link whose link it is and until when (17.2.5), so an app can show
 * which person it is for. An unknown, forged, used or expired token, or one of another prefix, all
 * answer `auth.link_invalid`.
 */
const checkPasskeyLinkDef = defineQuery(authBase, {
  input: shape({ token: field.secret() }),
  output: shape({ subject: field.subject(), expiresAt: field.instant() }),
  errors: [linkInvalid],
  auth: { public: true },
  *read(input, ctx) {
    const link = yield* openPasskeyLink(ctx, input.token);
    return { subject: link.subject, expiresAt: link.expiresAt };
  },
});

type CheckPasskeyLinkPart = typeof checkPasskeyLinkDef;
/** The action's type, named once so the rules and the manifest do not repeat it. */
export interface CheckPasskeyLink extends CheckPasskeyLinkPart {}
export const checkPasskeyLink: CheckPasskeyLink = checkPasskeyLinkDef;

import { defineCommand, field, shape } from '@keelwerk/core';
import { authBase } from '../base.ts';
import { passkeyLink } from '../entities/passkey-link.ts';
import { passkeyExists } from '../errors/passkey-exists.ts';
import { tooManyRecords } from '../errors/too-many-records.ts';
import { livePasskeys } from '../lib/live-passkeys.ts';
import { opaqueSubject } from '../lib/opaque-subject.ts';
import { passkeyLinkMinutes } from '../lib/passkey-link-minutes.ts';
import { passkeyLinkPrefix } from '../lib/passkey-link-prefix.ts';
import { retirePasskeyLinks } from '../lib/retire-passkey-links.ts';

const subjectBytes = 16;

/**
 * The operator's one-time link by which a person registers a passkey without a session (17.2.5): it
 * answers the token, shown once, its expiry and the subject, 15 minutes and one use. Without
 * `subject` it draws a fresh opaque subject as `auth.signUp` does, for a person who has none (the
 * app records the answered subject on its person before it hands the link out). A subject that holds
 * a live passkey needs `allowExisting`, so no caller hands out a second way in by mistake. A new
 * link retires the subject's older ones; the unit is serializable, so two issues for one subject at
 * once leave one live link (on PostgreSQL the second to commit is repeated and retires the first
 * link). The log line names the subject and the expiry, never the token or its public id.
 */
const issuePasskeyLinkDef = defineCommand(authBase, {
  input: shape({ subject: field.subject().optional(), allowExisting: field.boolean().optional() }),
  output: shape({ token: field.string(), expiresAt: field.instant(), subject: field.subject() }),
  shownOnce: ['token'],
  principal: 'operator',
  errors: [passkeyExists, tooManyRecords],
  execution: 'sync',
  isolation: 'serializable',
  *decide(input, ctx) {
    const subject = input.subject ?? opaqueSubject(yield* ctx.random(subjectBytes));
    if (input.allowExisting !== true && (yield* livePasskeys(ctx, subject)).length > 0) {
      throw passkeyExists();
    }
    const retired = yield* retirePasskeyLinks(ctx, subject);
    const id = yield* ctx.newId(passkeyLink);
    const issued = yield* ctx.secrets.issue({ prefix: passkeyLinkPrefix });
    const expiresAt = ctx.clock.now().add({ minutes: passkeyLinkMinutes });
    ctx.log.info('passkey link issued', { subject, expiresAt: expiresAt.toString() });
    return {
      events: [
        ...retired,
        ctx.write.auth.passkeyLink.create({
          id,
          subject,
          publicId: issued.publicId,
          tokenVerifier: issued.verifier,
          expiresAt,
        }),
      ],
      result: { token: issued.plain, expiresAt, subject },
    };
  },
});

type IssuePasskeyLinkPart = typeof issuePasskeyLinkDef;
/** The action's type, named once so the rules and the manifest do not repeat it. */
export interface IssuePasskeyLink extends IssuePasskeyLinkPart {}
export const issuePasskeyLink: IssuePasskeyLink = issuePasskeyLinkDef;

import { defineCommand, field, shape } from '@keelwerk/core';
import { authBase } from '../base.ts';
import { linkInvalid } from '../errors/link-invalid.ts';
import { passkeysNotConfigured } from '../errors/passkeys-not-configured.ts';
import { tooManyRecords } from '../errors/too-many-records.ts';
import { creationOptions } from '../lib/creation-options.ts';
import { handleNonceField } from '../lib/handle-nonce-field.ts';
import { openPasskeyLink } from '../lib/open-passkey-link.ts';
import { startRegistrationCeremony } from '../lib/start-registration-ceremony.ts';

/**
 * Starts the registration of a passkey by an operator's link (17.2.2, 17.2.5): the link is the
 * authority, so there is no session and no recent sign-in. After the link's checks it is the shared
 * start of `startRegistrationCeremony` for the link's subject, with a ceremony that carries the link
 * and never outlives it. The link is not used up here: a person may start again within its 15
 * minutes, and each start writes one ceremony. The options are shown once. `handleNonce` works as in
 * `auth.startPasskeyRegistration`.
 */
const startLinkRegistrationDef = defineCommand(authBase, {
  input: shape({ token: field.secret(), handleNonce: handleNonceField }),
  output: shape({ ceremonyId: field.ref.own('ceremony'), options: field.json(creationOptions) }),
  shownOnce: ['options'],
  errors: [linkInvalid, passkeysNotConfigured, tooManyRecords],
  auth: { public: true },
  execution: 'sync',
  *decide(input, ctx) {
    const link = yield* openPasskeyLink(ctx, input.token);
    return yield* startRegistrationCeremony(ctx, link.subject, input.handleNonce, link);
  },
});

type StartLinkRegistrationPart = typeof startLinkRegistrationDef;
/** The action's type, named once so the rules and the manifest do not repeat it. */
export interface StartLinkRegistration extends StartLinkRegistrationPart {}
export const startLinkRegistration: StartLinkRegistration = startLinkRegistrationDef;

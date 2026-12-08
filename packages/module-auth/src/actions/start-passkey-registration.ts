import { defineCommand, field, shape } from '@keelwerk/core';
import { authBase } from '../base.ts';
import { passkeysNotConfigured } from '../errors/passkeys-not-configured.ts';
import { reauthenticationRequired } from '../errors/reauthentication-required.ts';
import { tooManyRecords } from '../errors/too-many-records.ts';
import { creationOptions } from '../lib/creation-options.ts';
import { handleNonceField } from '../lib/handle-nonce-field.ts';
import { isRecentlyAuthenticated } from '../lib/is-recently-authenticated.ts';
import { startRegistrationCeremony } from '../lib/start-registration-ceremony.ts';

/**
 * Starts the registration of a passkey for the signed-in person (17.2.2): a recent sign-in, then
 * the shared start of `startRegistrationCeremony`: the tenant's relying party, fewer than 25 live
 * passkeys, a ceremony of five minutes and the options for the browser, which are shown once. The
 * handle of a new passkey is drawn from the recorded random answer and `handleNonce`, as that start
 * describes. Two starts that read at the same moment can still draw two handles; the finishes are
 * serializable, so two finishes at the same moment can no longer both commit.
 */
const startPasskeyRegistrationDef = defineCommand(authBase, {
  input: shape({ handleNonce: handleNonceField }),
  output: shape({ ceremonyId: field.ref.own('ceremony'), options: field.json(creationOptions) }),
  shownOnce: ['options'],
  principal: 'user',
  errors: [reauthenticationRequired, passkeysNotConfigured, tooManyRecords],
  execution: 'sync',
  *decide(input, ctx) {
    if (!(yield* isRecentlyAuthenticated(ctx))) throw reauthenticationRequired();
    return yield* startRegistrationCeremony(
      ctx,
      ctx.principal.subject,
      input.handleNonce,
      undefined,
    );
  },
});

type StartPasskeyRegistrationPart = typeof startPasskeyRegistrationDef;
/** The action's type, named once so the rules and the manifest do not repeat it. */
export interface StartPasskeyRegistration extends StartPasskeyRegistrationPart {}
export const startPasskeyRegistration: StartPasskeyRegistration = startPasskeyRegistrationDef;

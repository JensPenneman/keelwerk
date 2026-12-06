import { defineRule } from '@keelwerk/core';
import { finishPasskeyRegistration } from '../../actions/finish-passkey-registration.ts';
import { authBase } from '../../base.ts';
import { sessionOnlyReason } from '../../lib/session-only-reason.ts';
import { signedInBySession } from '../../lib/signed-in-by-session.ts';

export const sessionOnly = defineRule(authBase, finishPasskeyRegistration, {
  effect: 'deny',
  principal: 'user',
  when: (ctx) => !signedInBySession(ctx.principal),
  reason: sessionOnlyReason,
});

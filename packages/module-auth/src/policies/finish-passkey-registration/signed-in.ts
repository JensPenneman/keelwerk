import { defineRule } from '@keelwerk/core';
import { finishPasskeyRegistration } from '../../actions/finish-passkey-registration.ts';
import { authBase } from '../../base.ts';

export const signedIn = defineRule(authBase, finishPasskeyRegistration, {
  effect: 'allow',
  principal: 'user',
});

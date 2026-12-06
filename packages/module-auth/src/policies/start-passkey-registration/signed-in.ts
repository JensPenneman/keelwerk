import { defineRule } from '@keelwerk/core';
import { startPasskeyRegistration } from '../../actions/start-passkey-registration.ts';
import { authBase } from '../../base.ts';

export const signedIn = defineRule(authBase, startPasskeyRegistration, {
  effect: 'allow',
  principal: 'user',
});

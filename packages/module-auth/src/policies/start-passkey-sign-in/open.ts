import { defineRule } from '@keelwerk/core';
import { startPasskeySignIn } from '../../actions/start-passkey-sign-in.ts';
import { authBase } from '../../base.ts';

export const open = defineRule(authBase, startPasskeySignIn, { effect: 'allow', public: true });

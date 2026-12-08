import { defineRule } from '@keelwerk/core';
import { signInWithPasskey } from '../../actions/sign-in-with-passkey.ts';
import { authBase } from '../../base.ts';

export const open = defineRule(authBase, signInWithPasskey, { effect: 'allow', public: true });

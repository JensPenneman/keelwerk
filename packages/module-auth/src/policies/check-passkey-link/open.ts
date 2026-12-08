import { defineRule } from '@keelwerk/core';
import { checkPasskeyLink } from '../../actions/check-passkey-link.ts';
import { authBase } from '../../base.ts';

export const open = defineRule(authBase, checkPasskeyLink, { effect: 'allow', public: true });

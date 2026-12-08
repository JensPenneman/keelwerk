import { defineRule } from '@keelwerk/core';
import { listPasskeys } from '../../actions/list-passkeys.ts';
import { authBase } from '../../base.ts';

export const signedIn = defineRule(authBase, listPasskeys, { effect: 'allow', principal: 'user' });

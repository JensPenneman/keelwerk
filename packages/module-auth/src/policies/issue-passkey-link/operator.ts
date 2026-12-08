import { defineRule } from '@keelwerk/core';
import { issuePasskeyLink } from '../../actions/issue-passkey-link.ts';
import { authBase } from '../../base.ts';

export const operator = defineRule(authBase, issuePasskeyLink, {
  effect: 'allow',
  principal: 'operator',
});

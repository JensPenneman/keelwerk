import { defineRule } from '@keelwerk/core';
import { setRelyingParty } from '../../actions/set-relying-party.ts';
import { authBase } from '../../base.ts';

export const operator = defineRule(authBase, setRelyingParty, {
  effect: 'allow',
  principal: 'operator',
});

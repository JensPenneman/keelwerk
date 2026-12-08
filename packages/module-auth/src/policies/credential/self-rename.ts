import { defineRule } from '@keelwerk/core';
import { authBase } from '../../base.ts';
import { credential } from '../../entities/credential.ts';

export const selfRename = defineRule(authBase, credential, {
  effect: 'allow',
  actions: ['rename'],
  principal: 'user',
  where: (ctx) => ({ subject: ctx.principal.subject }),
});

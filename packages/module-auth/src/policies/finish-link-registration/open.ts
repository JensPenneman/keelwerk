import { defineRule } from '@keelwerk/core';
import { finishLinkRegistration } from '../../actions/finish-link-registration.ts';
import { authBase } from '../../base.ts';

export const open = defineRule(authBase, finishLinkRegistration, { effect: 'allow', public: true });

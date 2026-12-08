import { defineRule } from '@keelwerk/core';
import { startLinkRegistration } from '../../actions/start-link-registration.ts';
import { authBase } from '../../base.ts';

export const open = defineRule(authBase, startLinkRegistration, { effect: 'allow', public: true });

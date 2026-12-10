import { defineError } from '@keelwerk/core';

const code = 'accounts.email_taken';
export const taken = defineError(code, { kind: 'conflict' });

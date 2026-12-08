import { defineError } from '@keelwerk/core';

export const lastCredential = defineError('auth.last_credential', {
  kind: 'conflict',
  message: 'This is the last way to sign in to this account.',
});

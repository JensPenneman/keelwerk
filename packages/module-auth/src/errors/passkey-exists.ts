import { defineError } from '@keelwerk/core';

export const passkeyExists = defineError('auth.passkey_exists', {
  kind: 'conflict',
  message: 'This subject already has a passkey.',
});

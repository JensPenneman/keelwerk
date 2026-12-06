import { defineError } from '@keelwerk/core';

export const ceremonyInvalid = defineError('auth.ceremony_invalid', {
  kind: 'validation',
  message: 'This passkey ceremony is unknown, expired or already used.',
});

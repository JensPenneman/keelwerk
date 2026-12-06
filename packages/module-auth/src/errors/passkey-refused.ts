import { defineError } from '@keelwerk/core';

export const passkeyRefused = defineError('auth.passkey_refused', {
  kind: 'validation',
  message: 'The passkey could not be verified.',
});

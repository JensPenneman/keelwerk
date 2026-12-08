import { defineError } from '@keelwerk/core';

export const unknownCredential = defineError('auth.unknown_credential', {
  kind: 'unauthenticated',
  message: 'This passkey is not known here.',
});

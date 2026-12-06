import { defineError } from '@keelwerk/core';

export const passkeysNotConfigured = defineError('auth.passkeys_not_configured', {
  kind: 'forbidden',
  message: 'Passkeys are not set up for this tenant.',
});

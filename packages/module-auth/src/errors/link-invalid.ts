import { defineError } from '@keelwerk/core';

export const linkInvalid = defineError('auth.link_invalid', {
  kind: 'not_found',
  message: 'This passkey link is unknown, expired or already used.',
});

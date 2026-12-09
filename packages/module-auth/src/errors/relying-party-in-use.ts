import { defineError } from '@keelwerk/core';

export const relyingPartyInUse = defineError('auth.relying_party_in_use', {
  kind: 'conflict',
  message: 'Passkeys are bound to the current relying party id.',
});

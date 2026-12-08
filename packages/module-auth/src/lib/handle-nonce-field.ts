import { field } from '@keelwerk/core';

const handleNonceFieldDef = field.string({
  minLength: 43,
  maxLength: 43,
  pattern: '^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$',
});

type HandleNonceFieldPart = typeof handleNonceFieldDef;
/** The canonical unpadded base64url form of exactly 32 bytes: 43 characters, the last with its two spare bits zero. */
export interface HandleNonceField extends HandleNonceFieldPart {}
export const handleNonceField: HandleNonceField = handleNonceFieldDef;

import { defineError } from '@keelwerk/core';

const word = 'taken';
export const substituted = defineError(`accounts.email_${word}`, { kind: 'conflict' });

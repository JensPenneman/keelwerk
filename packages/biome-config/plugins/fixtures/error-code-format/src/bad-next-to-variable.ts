import { defineError } from '@keelwerk/core';

const code = 'accounts.email_taken';
export function both(): unknown[] {
  return [
    defineError(code, { kind: 'conflict' }),
    defineError('accounts.emailTaken', { kind: 'conflict' }), // expect: plugin/error-code-format
  ];
}

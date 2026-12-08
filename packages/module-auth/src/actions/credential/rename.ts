import { defineCommand, errors, field, shape } from '@keelwerk/core';
import { authBase } from '../../base.ts';
import { credential } from '../../entities/credential.ts';
import { passkeyNamePattern } from '../../lib/passkey-name-pattern.ts';

const longest = 60;

/**
 * Names a passkey, or renames it (17.2.8): the trimmed text is written to the sealed `name`, which
 * `auth.listPasskeys` answers as `label`. The field takes one to 60 characters, and the trimmed text
 * must not be empty. A person may rename at any time, so a recent sign-in is not asked for. The
 * answer names the credential only, so no hidden field leaves with it.
 */
export const rename = defineCommand(authBase, credential, {
  input: shape({
    label: field
      .string({ minLength: 1, maxLength: longest, pattern: passkeyNamePattern })
      .personal(),
  }),
  output: shape({ credentialId: field.ref.own('credential') }),
  execution: 'sync',
  decide: (input, current, ctx) => {
    const name = input.label.trim();
    if (name.length === 0) {
      throw errors.validation('The name is empty.', {
        issues: [{ path: ['label'], message: 'must not be empty' }],
      });
    }
    return {
      events: [ctx.write.auth.credential.update(current, { name })],
      result: { credentialId: current.id },
    };
  },
});

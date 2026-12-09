import type { MigrationFile } from '@keelwerk/core';

export const migration: MigrationFile = {
  id: '0005-sign-in-challenge-key',
  steps: [
    {
      column: {
        constraints: {},
        default: null,
        field: 'challengeKey',
        kind: 'secret',
        name: 'challenge_key',
        nullable: true,
      },
      entity: 'auth.relyingParty',
      field: 'challengeKey',
      op: 'addColumn',
    },
  ],
  track: 'auth',
};

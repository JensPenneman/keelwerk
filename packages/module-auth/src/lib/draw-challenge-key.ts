import type { DecideContext, Gen } from '@keelwerk/core';
import type { AuthBase } from '../base.ts';

/** Draws a new per-tenant challenge key: the plain of an issued secret (prefix `rpk`), which no record keeps. */
export function* drawChallengeKey(ctx: {
  readonly secrets: DecideContext<AuthBase>['secrets'];
}): Gen<string> {
  return (yield* ctx.secrets.issue({ prefix: 'rpk' })).plain;
}

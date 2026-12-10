import { errors } from '../errors/errors.ts';
import type { StateToken } from '../events/state-token.ts';
import type { ReadContextInput } from '../interpreter/build-read-context.ts';
import type { LiveEffectStatusPlan } from '../live/live-effect-status-plan.ts';
import type { LiveEffectsPlan } from '../live/live-effects-plan.ts';
import type { LivePokesPlan } from '../live/live-pokes-plan.ts';
import type { LiveSourcePlan } from '../live/live-source-plan.ts';
import { planLiveSource } from '../live/plan-live-source.ts';
import type { WatchInput } from '../live/watch-input.ts';
import type { ActionEntry } from '../registry/action-entry.ts';
import { completeLivePlan } from './complete-live-plan.ts';
import type { LiveKernelAuthority } from './live-kernel-authority.ts';
import { sourceContextOf } from './source-context-of.ts';

/**
 * The live plan of a subscription and the kernel authority it answers under (section 9.2): a
 * `watch` action resumes its own entity from the input or the token; a live source is run once for
 * this caller (`sourceContextOf`), planned and completed (`completeLivePlan`). Anything else is
 * unsupported. Nothing runs here; the caller starts the plan.
 */
export function chooseLivePlan(
  input: ReadContextInput & {
    readonly action: ActionEntry;
    /** The validated and translated input of the call. */
    readonly value: unknown;
    /** The token the call resumes from, when it has one. */
    readonly after: StateToken | undefined;
  },
): {
  readonly plan: LiveSourcePlan | LivePokesPlan | LiveEffectsPlan | LiveEffectStatusPlan;
  readonly authority: (LiveKernelAuthority & { readonly entity: string }) | undefined;
} {
  const { action } = input;
  if (action.generated === 'watch' && action.entity !== undefined) {
    const watched = input.value as WatchInput<unknown>;
    return {
      plan: {
        entity: action.entity,
        input: watched,
        after: input.after ?? (watched.after as StateToken | undefined),
        maps: [],
      },
      authority: undefined,
    };
  }
  if (action.generated !== undefined)
    throw errors.unsupported(`"${action.ref}" is not a live source.`);
  const description = action.handler(input.value, sourceContextOf(input), input.after);
  const planned = planLiveSource(description, { action, registry: input.registry });
  return completeLivePlan(planned, input.after, input.principal);
}

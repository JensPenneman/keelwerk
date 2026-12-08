import type { Logger } from '../observability/logger.ts';
import type { DecisionHook, InvocationDecision } from './decision-hook.ts';

/** Tells the decision hook of one finished invocation or subscription; a hook that throws is logged, never raised. */
export function reportDecision(
  hook: DecisionHook | undefined,
  log: Logger,
  decision: InvocationDecision,
): void {
  if (hook === undefined) return;
  try {
    hook(decision);
  } catch (error) {
    log.warn('the decision hook failed', { error: String(error) });
  }
}

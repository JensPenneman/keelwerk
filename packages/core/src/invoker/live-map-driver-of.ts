import { driveHandler } from '../interpreter/drive-handler.ts';
import { runReadUnit } from '../interpreter/run-read-unit.ts';
import type { RunReadUnitInput } from '../interpreter/run-read-unit-input.ts';
import type { LiveMapDriver } from '../live/live-map-driver.ts';

/**
 * Runs one read-only unit of the subscription's target per generator item, with the `authorities`
 * the source context registered its requests under. The principal and the flags are read again for
 * every item from `subject`, which the hub's renewal updates, so a map never loads under what the
 * subscriber has since lost (15.4.3 step 5). The unit ends when `invocation` aborts or when the
 * stream does. A yield that is not a request is `core.request_not_allowed`; a failed answer ends the stream.
 *
 * `input.transport` is the transport of the call that subscribed, although no request a map can
 * yield today selects rules with it: the source context (`sourceContextOf`) exposes only flag
 * requests, and a flag request selects no rule; the transport reaches rule selection only through
 * a load (`createCallerViews`) and an `ask` (`answerAsk`). It is passed so that a later member of
 * the source context that yields a load or an ask is judged under the subscribing call's transport
 * and not under `null`; that member needs its own test, as nothing can tell this driver from one
 * given `null` now.
 */
export function liveMapDriverOf(
  input: Omit<RunReadUnitInput, 'principal' | 'flags' | 'signal'>,
  subject: () => Pick<RunReadUnitInput, 'principal' | 'flags'>,
  invocation: AbortSignal,
): LiveMapDriver {
  return async (generator, stopped) => {
    const result = await runReadUnit(
      {
        ...input,
        ...subject(),
        signal: stopped === undefined ? invocation : AbortSignal.any([invocation, stopped]),
      },
      (_handler, answer) => driveHandler(generator, answer),
    );
    return result.output;
  };
}

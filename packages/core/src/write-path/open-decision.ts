import type { DecisionRequest } from '../events/decision-request.ts';
import type { FlagRead } from '../events/flag-read.ts';
import type { RecordedAnswer } from '../events/recorded-answer.ts';
import type { RecordedRead } from '../events/recorded-read.ts';
import { newUuidV7 } from '../ids/new-uuid-v7.ts';
import type { ScopeRunner } from '../interpreter/answer-deps.ts';
import { buildReadContext } from '../interpreter/build-read-context.ts';
import { createRequestAnswerer } from '../interpreter/create-request-answerer.ts';
import { dispatchRequest } from '../interpreter/dispatch-request.ts';
import { driveHandler } from '../interpreter/drive-handler.ts';
import type { RequestAuthorities } from '../interpreter/request-authorities.ts';
import type { AnswerContext } from '../kernel/answer-context.ts';
import type { Clock } from '../kernel/clock.ts';
import type { AnyRequest } from '../protocol/any-request.ts';
import type { EntityEntry } from '../registry/entity-entry.ts';
import type { Unit } from '../storage/unit.ts';
import { buildDecideContext } from './build-decide-context.ts';
import { refuseEffectInUnit } from './refuse-effect-in-unit.ts';
import type { RunCommandInput } from './run-command-input.ts';
import { trackedRequest } from './tracked-request.ts';

/** What one decision is opened with. */
export interface OpenDecisionInput {
  readonly run: RunCommandInput;
  readonly unit: Unit;
  readonly form: 'decide' | 'prepare';
  /** The invocation's clock: one instant for the whole command. */
  readonly clock: Clock;
  readonly prepared?: unknown;
  /**
   * Prepare only (7.9.4 phase 2): opens the read-only unit one top-level request is answered in, so each
   * load has its own unit and none is open while a `perform` runs; `unit` is then `closedUnit`, which a
   * top-level `perform` receives. A `perform` nested in `all` or in a Maybe body is refused with
   * `refuseEffectInUnit`. Absent: every request is answered in `unit`.
   */
  readonly openUnit?: <T>(fn: (unit: Unit) => Promise<T>) => Promise<T>;
  readonly target?: {
    readonly entry: EntityEntry;
    readonly row: Readonly<Record<string, unknown>>;
  };
  /** A process manager's job: the process, its instance's stream and the event names `ctx.events` builds drafts for. */
  readonly process?: {
    readonly ref: string;
    readonly streamId: string;
    readonly events: readonly string[];
  };
}

/** A decision being driven in a unit: its context, and what the interpreter recorded while answering. */
export interface OpenedDecision {
  readonly ctx: Readonly<Record<string, unknown>>;
  readonly reads: RecordedRead[];
  readonly answers: RecordedAnswer[];
  readonly flags: Map<string, FlagRead>;
  /** What the handler read of the request (its transport, user agent or connection), as the decision record keeps it; undefined when it read neither (S-126). */
  request(): DecisionRequest | undefined;
  /** Drives what the handler returned, answering each request in the unit. */
  drive(result: unknown): Promise<unknown>;
}

/**
 * Opens the interpreter for one decision (phases 2 and 5 of section 7.9.4): the contexts, the
 * answerers of `runRead`, and the decision record's reads, answers and flags. `prepare` and
 * `decide` share it; only the form differs, and a `prepare` unit is read-only (S-05).
 */
export function openDecision(input: OpenDecisionInput): OpenedDecision {
  const { run, unit } = input;
  const { registry, adapter, action } = run;
  const { rules } = run;
  const transport = run.transport ?? null;
  const authority = action.contributedBy ?? action.module;
  const reads: RecordedRead[] = [];
  const answers: RecordedAnswer[] = [];
  const flags = new Map<string, FlagRead>();
  const authorities: RequestAuthorities = new WeakMap();
  const tracked = trackedRequest(run.request);
  const contexts = buildReadContext({
    registry,
    authorities,
    rules,
    principal: run.principal,
    scope: run.scope,
    clock: input.clock,
    request: tracked.request,
    config: run.config ?? (() => undefined),
    log: run.log,
    trace: run.trace,
    flags: run.flags,
    transport,
  });
  const inScope: ScopeRunner =
    run.concurrentUnits === true
      ? (_from, scope, fn) =>
          adapter.unit(run.namespaceOf?.(scope) ?? run.namespace, scope, fn, { readOnly: true })
      : (from, scope, fn) => from.nested(fn, { as: scope, readOnly: true });
  const answerer = createRequestAnswerer({
    rules,
    transport,
    action,
    inScope,
    contexts,
    authorities,
    replace: {
      ...run.replace,
      ...(input.form === 'decide' ? { perform: refuseEffectInUnit } : {}),
    },
  });
  const contextOf = (unit: Unit, refusePerform: boolean): AnswerContext => {
    const context: AnswerContext = {
      registry,
      unit,
      scope: run.scope,
      principal: run.principal,
      module: authority,
      form: input.form,
      clock: input.clock,
      keys: run.keys,
      compute: run.compute,
      log: run.log,
      flags,
      flagSnapshot: run.flags,
      answer: (request) =>
        refusePerform && request.kind === 'perform'
          ? refuseEffectInUnit()
          : dispatchRequest(answerer, request, context),
      record: {
        read: (read) => {
          reads.push(read);
        },
        answer: (answer) => {
          answers.push(answer);
        },
        flag: (read) => {
          flags.set(read.key, read);
        },
      },
    };
    return context;
  };
  const { openUnit } = input;
  const context = contextOf(unit, false);
  // With `openUnit`, a top-level request is answered in a unit of its own, and a `perform` in none.
  const answerTopLevel = (request: AnyRequest): Promise<unknown> => {
    if (openUnit === undefined) return context.answer(request);
    if (request.kind === 'perform') return context.answer(request);
    return openUnit((opened) => contextOf(opened, true).answer(request));
  };
  const ctx = buildDecideContext({
    base: contexts.forModule(authority),
    registry,
    authorities,
    module: authority,
    prepared: input.prepared,
    ...(input.target === undefined ? {} : { target: input.target }),
    ...(input.process === undefined ? {} : { process: input.process }),
    withPerform: input.form === 'prepare',
    newId: (entity) => {
      const value = newUuidV7();
      answers.push({ kind: 'id', entity, value });
      return value;
    },
  });
  return {
    ctx,
    reads,
    answers,
    flags,
    request: tracked.read,
    drive: (result) => driveHandler(result, answerTopLevel),
  };
}

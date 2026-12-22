import type { RulePart } from '../dsl/define-rule.ts';
import type { Id } from '../ids/id.ts';
import type { ActionPart, PartTypes, RowOutput } from '../model/action-part.ts';
import type { InstanceInput } from '../model/instance-input.ts';
import type { Prettify } from '../model/prettify.ts';
import type { Empty } from '../types/empty.ts';
import type { CoreBase } from './core-base-type.ts';

export type CoreQuery<Out = unknown> = ActionPart<
  'query',
  CoreBase,
  null,
  'sync',
  PartTypes<Prettify<Empty>, Out, never, never>
>;
export type TenantCommand<In> = ActionPart<
  'command',
  CoreBase,
  'tenant',
  'sync',
  PartTypes<
    Prettify<Prettify<In & {}> & InstanceInput<'core.tenant'>>,
    RowOutput<'core.tenant'>,
    never,
    never
  >
>;
export type AsyncCommand<In, Out> = ActionPart<
  'command',
  CoreBase,
  null,
  'async',
  PartTypes<Prettify<In & {}>, Out, never, never>
>;
export type BackendCreate<In, Out> = ActionPart<
  'command',
  CoreBase,
  'backend',
  'sync',
  PartTypes<Prettify<In & {}>, Out, never, never>
>;
export type TenantCreate<In, Out> = ActionPart<
  'command',
  CoreBase,
  'tenant',
  'sync',
  PartTypes<Prettify<In & {}>, Out, never, never>
>;
export type FlagCreate<In, Out> = ActionPart<
  'command',
  CoreBase,
  'flag',
  'sync',
  PartTypes<Prettify<In & {}>, Out, never, never>
>;
export type QuotaCreate<In, Out> = ActionPart<
  'command',
  CoreBase,
  'quota',
  'sync',
  PartTypes<Prettify<In & {}>, Out, never, never>
>;
export type FlagCommand<In> = ActionPart<
  'command',
  CoreBase,
  'flag',
  'sync',
  PartTypes<
    Prettify<Prettify<In & {}> & InstanceInput<'core.flag'>>,
    RowOutput<'core.flag'>,
    never,
    never
  >
>;
export type FlagQuery<In, Out> = ActionPart<
  'query',
  CoreBase,
  'flag',
  'sync',
  PartTypes<Prettify<In & {}>, Out, never, never>
>;
export type TokenCreate<In, Out> = ActionPart<
  'command',
  CoreBase,
  'operatorToken',
  'sync',
  PartTypes<Prettify<In & {}>, Out, never, never>
>;
export type TokenCommand<In, Out> = ActionPart<
  'command',
  CoreBase,
  'operatorToken',
  'sync',
  PartTypes<Prettify<Prettify<In & {}> & InstanceInput<'core.operatorToken'>>, Out, never, never>
>;

export type CoreInputQuery<In, Out> = ActionPart<
  'query',
  CoreBase,
  null,
  'sync',
  PartTypes<Prettify<In & {}>, Out, never, never>
>;
export type CoreCommand<In, Out> = ActionPart<
  'command',
  CoreBase,
  null,
  'sync',
  PartTypes<Prettify<In & {}>, Out, never, never>
>;
export type OperatorsRule<Action> = { readonly operators: RulePart<CoreBase, Action, readonly []> };
export type ApiUsageInput = {
  readonly since?: string | undefined;
  readonly until?: string | undefined;
  readonly backendId?: string | undefined;
  readonly apiVersion?: string | undefined;
  readonly item?: string | undefined;
};

export type EffectStatusInput = { readonly id: Id<'core.effect'> };
export type EffectStatusWatchInput = { readonly ids: readonly Id<'core.effect'>[] };
export type CoreSubscription<In, Ev> = ActionPart<
  'subscription',
  CoreBase,
  null,
  'sync',
  PartTypes<Prettify<In & {}>, Ev, never, Ev>
>;

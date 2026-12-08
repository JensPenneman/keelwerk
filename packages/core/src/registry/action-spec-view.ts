import type { AnyErrorDefinition } from '../errors/error-definition.ts';
import type { StandardSchemaV1 } from '../fields/standard-schema-v1.ts';
import type { AnyActionPart } from '../model/action-part.ts';
import type { PrincipalKind } from '../principals/principal-kind.ts';
import type { ActionHandler } from './action-handler.ts';

/** The members of an action literal that `compose` reads. */
export interface ActionSpecView {
  readonly input?:
    | {
        readonly kind?: string;
        readonly fields?: object;
        /** `outcomeOf(effect, extra)`: the shape of the continuation's `with` input. */
        readonly extra?: { readonly kind?: string; readonly fields?: object };
      }
    | undefined;
  readonly output?: {
    readonly kind?: string;
    readonly form?: string;
    readonly entity?: { readonly prefix: string };
  };
  /** A subscription's event shape: what each item it delivers looks like (7.3). */
  readonly event?: StandardSchemaV1;
  readonly errors?: readonly AnyErrorDefinition[];
  readonly auth?: 'policy' | { readonly public: true };
  readonly principal?: PrincipalKind | readonly PrincipalKind[];
  readonly scope?: 'tenant' | 'backend' | 'deployment' | 'invocation';
  readonly idempotent?: boolean;
  readonly gate?: string;
  readonly timeoutMs?: number;
  readonly idempotency?: { readonly window: string };
  readonly hints?: { readonly [transport: string]: unknown };
  readonly description?: string;
  readonly deprecated?: { readonly reason: string; readonly at?: string; readonly sunset?: string };
  readonly offline?: boolean;
  readonly internal?: unknown;
  /** Entity-mounted commands that create rows: no instance id (F-11b change note). */
  readonly creates?: boolean;
  readonly trace?: { readonly input: 'sealed'; readonly retention?: string };
  readonly shownOnce?: readonly string[];
  readonly isolation?: 'read-committed' | 'serializable';
  readonly page?: {
    readonly sortable?: readonly string[];
    readonly defaultSize?: number;
    readonly maxSize?: number;
  };
  readonly prepare?: ActionHandler;
  readonly decide?: ActionHandler;
  readonly read?: ActionHandler;
  readonly source?: ActionHandler;
}

/** An action part's literal. */
export function specOf(part: AnyActionPart): ActionSpecView {
  return part.spec as ActionSpecView;
}

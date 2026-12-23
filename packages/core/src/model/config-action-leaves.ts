import type { Shape } from '../fields/shape.ts';
import type { ShapeValue } from '../fields/shape-value.ts';
import type { Empty } from '../types/empty.ts';
import type { PartTypes } from './action-part.ts';
import type { ConfigView } from './config-view.ts';

interface ConfigLeaf<K extends string, T> {
  readonly kind: K;
  readonly execution: 'sync';
  readonly '~types'?: T;
}

/**
 * The action-tree leaf of `<module>.config.get` or `<module>.config.set` (G10) for config shape C of
 * module I: `get` answers the configuration as `ConfigView`, `set` takes the members to set.
 */
export type ConfigActionLeaf<N, C, I extends string> =
  C extends Shape<infer F>
    ? N extends 'get'
      ? ConfigLeaf<'query', PartTypes<Empty, { readonly values: ConfigView<C, I> }, never, never>>
      : N extends 'set'
        ? ConfigLeaf<
            'command',
            PartTypes<
              { readonly values: Partial<ShapeValue<F, I, 'input'>> },
              { readonly fields: readonly string[] },
              never,
              never
            >
          >
        : never
    : never;

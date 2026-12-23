import type { Shape } from '../fields/shape.ts';
import type { Empty } from '../types/empty.ts';
import type { ConfigEntity } from './config-entity.ts';

/** A base with `configAccess` and a config shape gains the `config` entity; any other base is unchanged. */
export type WithConfigEntity<B> = B extends {
  readonly configAccess: object;
  readonly config: infer C extends Shape;
}
  ? Omit<B, 'entities'> & {
      readonly entities: (B extends { readonly entities: infer E } ? E : Empty) & {
        readonly config: ConfigEntity<C>;
      };
    }
  : B;

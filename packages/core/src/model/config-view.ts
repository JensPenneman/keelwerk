import type { Shape } from '../fields/shape.ts';
import type { ShapeValue } from '../fields/shape-value.ts';
import { withheldMember } from '../fields/withheld-member.ts';
import type { SecretRef } from '../ids/secret-ref.ts';
import type { Empty } from '../types/empty.ts';

/** What `<module>.config.get` answers for config shape C of module I: stored values, set secrets as `kw:withheld`. */
export type ConfigView<C, I extends string> =
  C extends Shape<infer F>
    ? {
        readonly [K in keyof ShapeValue<F, I, 'stored'>]: ShapeValue<F, I, 'stored'>[K] extends
          | SecretRef
          | undefined
          ? typeof withheldMember | undefined
          : ShapeValue<F, I, 'stored'>[K];
      }
    : Empty;

/** The runtime view: every secret member of `values` that is set becomes `withheldMember`. */
export function configView(
  shape: Shape,
  values: Readonly<Record<string, unknown>>,
): Readonly<Record<string, unknown>> {
  const view: Record<string, unknown> = { ...values };
  for (const [name, member] of Object.entries(shape.fields)) {
    if (member.kind !== 'secret' || view[name] === undefined || view[name] === null) continue;
    view[name] = withheldMember;
  }
  return view;
}

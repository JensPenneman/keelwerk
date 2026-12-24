import { errors } from '../errors/errors.ts';
import type { NormalizerEntry, NormalizerRegistry } from './normalizer-registry.ts';
import type { PersonalDeclaration } from './personal-declaration.ts';

/** The normaliser a personal field names; an unregistered one is an internal error, never a silent `exact`. */
export function normalizerOf(
  context: { readonly normalizers: NormalizerRegistry },
  personal: PersonalDeclaration,
): NormalizerEntry {
  const found = context.normalizers.resolve(personal.normalize);
  if (found === undefined) {
    throw errors.internal(
      `The normaliser ${personal.normalize.id}@${personal.normalize.version} is not registered.`,
    );
  }
  return found;
}

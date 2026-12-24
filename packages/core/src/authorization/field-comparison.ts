import type { EvaluateOptions } from '../conditions/evaluate-options.ts';
import { normalizerOf } from '../fields/normalizer-of.ts';
import { normalizerRegistry } from '../fields/normalizer-registry.ts';
import type { EntityDescriptor } from '../storage/entity-descriptor.ts';

const context = { normalizers: normalizerRegistry() };

/**
 * How the values of an entity's fields compare in process, as the database compares them (section
 * 14.3.4): a decimal by its numeric value, an instant at the millisecond the store keeps, an id or a
 * reference as a UUID in any letter case, a personal text by its normaliser, every other value as it
 * is.
 */
export function fieldComparison(
  entity: EntityDescriptor,
): Required<Pick<EvaluateOptions, 'kindOf' | 'mapValue'>> {
  const fieldOf = (name: string) =>
    Object.hasOwn(entity.fields, name) ? entity.fields[name] : undefined;
  return {
    kindOf: (name) => fieldOf(name)?.kind,
    mapValue: (name, value) => {
      if (value instanceof Temporal.Instant) {
        return Temporal.Instant.fromEpochMilliseconds(value.epochMilliseconds);
      }
      if (typeof value !== 'string') return value;
      const field = fieldOf(name);
      if (name === 'id' || field?.kind === 'ref') return value.toLowerCase();
      return field === undefined || field.personal === false
        ? value
        : normalizerOf(context, field.personal).normalize(value);
    },
  };
}

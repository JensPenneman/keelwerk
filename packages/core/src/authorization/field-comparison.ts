import type { EvaluateOptions } from '../conditions/evaluate-options.ts';
import type { EntityDescriptor } from '../storage/entity-descriptor.ts';

/**
 * How the values of an entity's fields compare in process, as the database compares them (section
 * 14.3.4): a decimal by its numeric value, an instant at the millisecond the store keeps, an id or a
 * reference as a UUID in any letter case, every other value as it is.
 */
export function fieldComparison(
  entity: EntityDescriptor,
): Required<Pick<EvaluateOptions, 'kindOf' | 'mapValue'>> {
  const kindOf = (name: string) =>
    Object.hasOwn(entity.fields, name) ? entity.fields[name]?.kind : undefined;
  return {
    kindOf,
    mapValue: (name, value) => {
      if (value instanceof Temporal.Instant) {
        return Temporal.Instant.fromEpochMilliseconds(value.epochMilliseconds);
      }
      const uuid = name === 'id' || kindOf(name) === 'ref';
      return uuid && typeof value === 'string' ? value.toLowerCase() : value;
    },
  };
}

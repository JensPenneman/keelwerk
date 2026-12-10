import type { AnyField } from '../fields/field-def.ts';
import type { ShapeFields } from '../fields/shape.ts';
import type { StreamDeclaration } from '../model/stream-declaration.ts';

/** A stream is listed by the base (`defineModuleBase({ streams })`), so it takes no base (S-162). */
export function defineStream<const K extends AnyField, const Rf extends ShapeFields>(
  spec: Omit<StreamDeclaration<K, Rf>, 'kind'>,
): StreamDeclaration<K, Rf> {
  return { kind: 'stream', ...spec };
}

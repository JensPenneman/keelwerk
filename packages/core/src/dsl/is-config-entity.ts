import type { Shape } from '../fields/shape.ts';

/** Whether an entity is the `config` entity the core adds (G10): its `config` member is a shape. */
export function isConfigEntity(entity: object): entity is { readonly config: Shape } {
  const config: unknown = Reflect.get(entity, 'config');
  return typeof config === 'object' && config !== null && Reflect.get(config, 'kind') === 'shape';
}

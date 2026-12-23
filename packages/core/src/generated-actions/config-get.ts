import { errors } from '../errors/errors.ts';
import { configView } from '../model/config-view.ts';
import type { GeneratedRead } from './generated-read-input.ts';

/**
 * The generated `config.get` (G10): the module's effective configuration, every set secret member
 * shown as `kw:withheld`. The input names nothing; the module is the action's own.
 */
export const configGet: GeneratedRead = async (input) => {
  const { entry, config } = input;
  const stored = config?.(entry.module);
  if (entry.config === undefined || stored === undefined || stored === null) {
    throw errors.internal(`"${input.action.ref}" has no configuration to read.`);
  }
  return { values: configView(entry.config, stored as Readonly<Record<string, unknown>>) };
};

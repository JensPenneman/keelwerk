/**
 * The TypeID prefix of a module's `config` entity (G10): `cfg_` and the module id with every run
 * of characters outside `a-z` replaced by `_`, a trailing `_` dropped (a prefix holds no digit).
 */
export function configPrefixOf(moduleId: string): string {
  return `cfg_${moduleId.replace(/[^a-z]+/g, '_').replace(/_$/, '')}`;
}

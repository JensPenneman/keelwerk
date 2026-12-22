/** The capability names of a stored capability set (the inverse of `jobCapabilitySet`). */
export function jobCapabilities(set: string): readonly string[] {
  return set === '' ? [] : set.split(',');
}

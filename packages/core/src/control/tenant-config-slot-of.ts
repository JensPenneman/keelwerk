/** The `slot` of a core.tenantConfig row: `<module>@<backendId>@<tenantId>`. */
export function tenantConfigSlotOf(module: string, backendId: string, tenantId: string): string {
  return `${module}@${backendId}@${tenantId}`;
}

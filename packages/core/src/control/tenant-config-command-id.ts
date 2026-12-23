import { sha256 } from '../crypto/sha256.ts';
import { kernelCommandId } from '../ids/kernel-command-id.ts';

/**
 * The command id of the control step of a tenant's configuration change, final:
 * `kernelCommandId('config', <sha256 of [tenant id, command id]>, 'put')`. The receipt of a control
 * command is shared by every tenant, so the id names the tenant, and it has a fixed length whatever
 * the caller's command id is.
 */
export function tenantConfigCommandId(tenantId: string, commandId: string): string {
  return kernelCommandId('config', sha256(JSON.stringify([tenantId, commandId])), 'put');
}

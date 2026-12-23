import type { Shape } from '../fields/shape.ts';
import type { ControlProvenance } from '../principals/control-provenance.ts';

/** A tenant's change of one module's configuration (G10), as the invoker hands it to the control store. */
export interface TenantConfigChange {
  readonly backendId: string;
  readonly tenantId: string;
  readonly module: string;
  /** The module's config shape (5.7). */
  readonly shape: Shape;
  /** The members the tenant sets, as sent: a secret member holds its plain value. */
  readonly values: Readonly<Record<string, unknown>>;
  /** The call's command id: a repeat answers the first write. */
  readonly commandId?: string;
  /** The caller: the events' principal, correlation id and causation id. */
  readonly provenance: ControlProvenance;
}

/** The tenant overrides of module configuration in the control store (G10). */
export interface ControlTenantConfigs {
  /** Checks, seals and stores one change; `validation` naming module and member, `conflict` on a concurrent change. */
  put(change: TenantConfigChange): Promise<void>;
}

import { defineEntity } from '../../dsl/define-entity.ts';
import { configSchema } from '../../fields/config-schema.ts';
import { field } from '../../fields/field.ts';
import type { CoreBase } from '../core-base-type.ts';

/**
 * The `core.tenantConfig` entity (G10): one tenant's override of one module's configuration. A row
 * always names its tenant; `values` holds the module's config fields as the tenant set them, with
 * secrets sealed under the tenant's key. `slot` stays the row's identity (`tenantConfigSlotOf`:
 * module, backend and tenant). Provisioned from the registry like `core.quota`; no generated action.
 */
export const tenantConfig: CoreBase['entities']['tenantConfig'] = defineEntity({
  prefix: 'tcfg',
  fields: {
    slot: field.string().unique(),
    module: field.string(),
    backendId: field.ref.own('backend'),
    tenantId: field.ref.own('tenant'),
    values: field.json(configSchema),
  },
  // The scope directory reads a tenant's rows by its id (G10): without this index every tenant's
  // first read after a control change would scan the rows of every tenant.
  indexes: [{ fields: ['tenantId'] }],
  tenancy: 'deployment',
  generated: {
    get: false,
    query: false,
    changes: false,
    queryChanges: false,
    set: false,
    watch: false,
  },
});

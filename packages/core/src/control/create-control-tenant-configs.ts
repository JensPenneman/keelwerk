import { tenantConfig } from '../core-module/entities/tenant-config.ts';
import { errors } from '../errors/errors.ts';
import { unsealedCredentialMember } from '../fields/unsealed-credential-member.ts';
import { withheldMember } from '../fields/withheld-member.ts';
import type { Id } from '../ids/id.ts';
import type {
  ControlTenantConfigs,
  TenantConfigChange,
} from '../invoker/control-tenant-configs.ts';
import { configSecrets } from '../keys/config-secrets.ts';
import { maskInputMembers } from '../write-path/mask-input-members.ts';
import type { ControlStore } from './control-store.ts';
import { findControlRows } from './find-control-rows.ts';
import type { ControlDecide } from './run-control-command.ts';
import { runControlCommand } from './run-control-command.ts';
import { tenantConfigCommandId } from './tenant-config-command-id.ts';
import { tenantConfigSlotOf } from './tenant-config-slot-of.ts';

type Values = Readonly<Record<string, unknown>>;

function isValues(value: unknown): value is Values {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Refuses a change that names the core, a member the shape lacks, a nested secret, or a secret that
 * is no text or is the marker `config.get` answers for a set secret (`withheldMember`).
 */
function checkMembers(change: TenantConfigChange): void {
  const { module, shape, values } = change;
  if (module === 'core') {
    throw errors.validation('The configuration of "core" is not tenant-editable.');
  }
  for (const key of Object.keys(values)) {
    if (!Object.hasOwn(shape.fields, key)) {
      throw errors.validation(`The configuration of "${module}" has no member "${key}".`, {
        issues: [{ path: [module, key], message: 'Not a member of the configuration.' }],
      });
    }
  }
  const nested = unsealedCredentialMember('configuration', shape.fields);
  if (nested !== undefined) {
    throw errors.validation(
      `${module}.${nested} holds a secret at a position where the kernel does not seal it.`,
      {
        issues: [
          {
            path: [module, nested],
            message: 'The kernel does not seal a secret at this position.',
          },
        ],
      },
    );
  }
  for (const [name, member] of Object.entries(shape.fields)) {
    const value = values[name];
    if (member.kind !== 'secret' || value === undefined) continue;
    if (typeof value !== 'string' || value === withheldMember) {
      throw errors.validation(`${module}.${name} takes the secret's value.`, {
        issues: [{ path: [module, name], message: 'Expected the plain value of a secret.' }],
      });
    }
  }
}

/** Refuses merged values that the module's config shape rejects. */
function checkShape(change: TenantConfigChange, merged: Values): void {
  const { module } = change;
  const result = change.shape['~standard'].validate(merged);
  if (result instanceof Promise) {
    throw errors.internal(`The config shape of "${module}" is asynchronous.`);
  }
  if (result.issues !== undefined) {
    throw errors.validation(`The configuration of "${module}" is not valid.`, {
      issues: result.issues.map((issue) => ({
        path: [
          module,
          ...(issue.path ?? []).map((part) => String(typeof part === 'object' ? part.key : part)),
        ],
        message: issue.message,
      })),
    });
  }
}

/**
 * The tenant overrides of module configuration (G10): `put` checks the change against the
 * module's config shape merged over the backend's values, seals each secret under the tenant's key
 * (nothing is sealed before every check passed, as `createBackend`), then writes the
 * `core.tenantConfig` row of the module, backend and tenant in one control command. The row's
 * version read before the write must still be the stored one, else the change is a `conflict`.
 * The control command runs under `tenantConfigCommandId`, never the caller's id, and its receipt's
 * fingerprint covers the module and the values as given with every secret withheld.
 */
export function createControlTenantConfigs(
  store: ControlStore,
  changed: () => void,
): ControlTenantConfigs {
  return {
    async put(change) {
      const { backendId, tenantId, module, values } = change;
      checkMembers(change);
      const slot = tenantConfigSlotOf(module, backendId, tenantId);
      const [backend] = await findControlRows(store, 'core.backend', { id: backendId });
      const [row] = await findControlRows(store, 'core.tenantConfig', { slot });
      const backendValues = (backend?.config as Record<string, unknown> | undefined)?.[module];
      const currentValues = row === undefined ? {} : (row.values as Values);
      checkShape(change, {
        ...(isValues(backendValues) ? backendValues : {}),
        ...currentValues,
        ...values,
      });
      const sealed: Record<string, unknown> = { ...values };
      for (const [name, member] of Object.entries(change.shape.fields)) {
        const plain = values[name];
        if (member.kind !== 'secret' || typeof plain !== 'string') continue;
        sealed[name] = await configSecrets.seal(
          (scope, info, length) => store.keys.derive(scope, info, length),
          { backendId, tenantId, moduleId: module, field: name },
          plain,
        );
      }
      const stored = { ...currentValues, ...sealed };
      const readVersion = row?.version;
      const decide: ControlDecide = function* (ctx) {
        const current = yield* ctx.load.core.tenantConfig.one({ where: { slot } });
        if (current?.version !== readVersion) {
          throw errors.conflict(
            `The configuration of "${module}" changed meanwhile; read it again.`,
          );
        }
        if (current === undefined) {
          const id = yield* ctx.newId(tenantConfig);
          return {
            events: [
              ctx.write.core.tenantConfig.create({
                id,
                slot,
                module,
                backendId: backendId as Id<'core.backend'>,
                tenantId: tenantId as Id<'core.tenant'>,
                values: stored,
              }),
            ],
          };
        }
        return { events: [ctx.write.core.tenantConfig.update(current, { values: stored })] };
      };
      await runControlCommand(store, 'tenantConfig.put', decide, change.provenance, {
        ...(change.commandId === undefined
          ? {}
          : { commandId: tenantConfigCommandId(tenantId, change.commandId) }),
        fingerprintInput: {
          module,
          values: maskInputMembers(change.shape.fields, values, 'credentials'),
        },
      });
      changed();
    },
  };
}

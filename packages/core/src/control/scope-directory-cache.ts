import type { BackendRecord } from '../invoker/backend-record.ts';
import type { ScopeLookup } from '../invoker/scope-lookup.ts';
import type { TenantRecord } from '../invoker/tenant-record.ts';
import type { Logger } from '../observability/logger.ts';
import type { NamespaceRef } from '../storage/namespace-ref.ts';
import type { StorageRow } from '../storage/storage-row.ts';
import type { ControlStore } from './control-store.ts';
import { findControlRows } from './find-control-rows.ts';
import type { NamespaceBook } from './namespace-book.ts';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function statusOf(row: StorageRow): 'active' | 'suspended' {
  return row.status === 'suspended' ? 'suspended' : 'active';
}

function isConfig(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The directory the invoker resolves scopes with: reads over the control store, kept in a cache that the control namespace's change feed invalidates. */
export interface ScopeDirectoryCache {
  readonly lookup: ScopeLookup;
  /** The same reads that also find archived backends and tenants: for the workers that finish what an archived scope still owes, never for a request. */
  readonly archivedLookup: ScopeLookup;
  /** Drops every cached row; the next lookup reads the control store again. */
  invalidate(): void;
  /** Follows the control namespace's change feed until `signal` aborts; each wake-up invalidates the cache. */
  follow(signal: AbortSignal): Promise<void>;
}

/**
 * The scope directory over the control store (S-20): `byHostname` reads `core.domain`, the backend
 * and tenant lookups read `core.backend` and `core.tenant`. Only rows found are cached, so a
 * backend or tenant created a moment ago resolves at once; a changed or archived row is dropped
 * when the control namespace's feed wakes (a suspended tenant is therefore refused within one
 * poll or notification of the change).
 */
export function createScopeDirectoryCache(options: {
  readonly store: ControlStore;
  readonly book: NamespaceBook;
  readonly log: Logger;
  /**
   * Called before a backend, or a tenant of it, is first answered, and again after the cache was
   * dropped: it makes what the backend's scope needs in its namespace (idempotent; a failure fails
   * the lookup, which is not cached).
   */
  readonly provisionBackend?: (backend: {
    readonly backendId: string;
    readonly placementId: string;
    readonly namespace: NamespaceRef;
  }) => Promise<void>;
}): ScopeDirectoryCache {
  const { store, book } = options;
  const domains = new Map<string, { backendId: string; tenantId: string | null }>();
  const hostname: ScopeLookup['hostname'] = async (host) => {
    const known = domains.get(host);
    if (known !== undefined) return known;
    const [row] = await findControlRows(store, 'core.domain', { hostname: host });
    if (row === undefined) return undefined;
    const found = {
      backendId: String(row.backendId),
      tenantId: row.tenantId === null || row.tenantId === undefined ? null : String(row.tenantId),
    };
    domains.set(host, found);
    return found;
  };

  /** The reads of one reading of the directory: `includeArchived` also finds archived rows (the workers' reading, never the one that serves requests); each reading caches what it found. */
  const lookupOf = (includeArchived: boolean) => {
    const backends = new Map<string, BackendRecord>();
    const tenants = new Map<string, TenantRecord>();
    const backendRows = new Map<string, StorageRow>();

    const backendRow = async (id: string): Promise<StorageRow | undefined> => {
      const known = backendRows.get(id);
      if (known !== undefined) return known;
      const [row] = await findControlRows(store, 'core.backend', { id }, includeArchived);
      if (row !== undefined) backendRows.set(id, row);
      return row;
    };

    const lookup: ScopeLookup = {
      hostname,
      backend: async (id) => {
        // Row ids are uuids; text that is none names no backend (and must not reach a uuid column).
        if (!uuidPattern.test(id)) return undefined;
        const known = backends.get(id);
        if (known !== undefined) return known;
        const row = await backendRow(id);
        if (row === undefined) return undefined;
        const placement = String(row.placement);
        const record: BackendRecord = {
          id,
          app: String(row.app),
          placementId: placement,
          namespace: await book.namespaceOf(placement, String(row.app)),
          status: statusOf(row),
          ...(typeof row.apiVersion === 'string' ? { apiVersion: row.apiVersion } : {}),
          ...(isConfig(row.config) ? { config: row.config } : {}),
        };
        await options.provisionBackend?.({
          backendId: id,
          placementId: placement,
          namespace: record.namespace,
        });
        backends.set(id, record);
        return record;
      },
      tenant: async (id) => {
        if (!uuidPattern.test(id)) return undefined;
        const known = tenants.get(id);
        if (known !== undefined) return known;
        const [row] = await findControlRows(store, 'core.tenant', { id }, includeArchived);
        if (row === undefined) return undefined;
        const backend = await backendRow(String(row.backendId));
        if (backend === undefined) return undefined;
        const placement =
          typeof row.placement === 'string' ? row.placement : String(backend.placement);
        const overrides = Object.fromEntries(
          (await findControlRows(store, 'core.tenantConfig', { tenantId: id }, includeArchived))
            .map((found) => [found.module, found.values] as const)
            .filter(
              (entry): entry is [string, Readonly<Record<string, unknown>>] =>
                typeof entry[0] === 'string' && isConfig(entry[1]),
            ),
        );
        const record: TenantRecord = {
          id,
          backendId: String(row.backendId),
          placementId: placement,
          namespace: await book.namespaceOf(placement, String(backend.app)),
          status: statusOf(row),
          ...(typeof row.apiVersion === 'string' ? { apiVersion: row.apiVersion } : {}),
          ...(Object.keys(overrides).length === 0 ? {} : { config: overrides }),
        };
        await options.provisionBackend?.({
          backendId: record.backendId,
          placementId: placement,
          namespace: record.namespace,
        });
        tenants.set(id, record);
        return record;
      },
    };
    return {
      lookup,
      clear: () => {
        backends.clear();
        tenants.clear();
        backendRows.clear();
      },
    };
  };

  const serving = lookupOf(false);
  const archived = lookupOf(true);

  const invalidate = (): void => {
    domains.clear();
    serving.clear();
    archived.clear();
  };

  return {
    lookup: serving.lookup,
    archivedLookup: archived.lookup,
    invalidate,
    follow: async (signal) => {
      try {
        for await (const _wake of store.adapter.feed.wake([store.namespace], signal)) {
          invalidate();
        }
      } catch (error) {
        if (!signal.aborted) {
          options.log.error('the control namespace feed failed; the scope directory reads on', {
            cause: error,
          });
        }
      }
    },
  };
}

import type { PrincipalKind, QueuePause, QueuePauses } from '@keelwerk/core';
import { checkListLimit } from './check-list-limit.ts';
import { decodeInstant } from './decode-instant.ts';
import { encodeInstant } from './encode-instant.ts';
import { quoteIdentifier } from './postgres/quote-identifier.ts';
import type { SqlRow } from './run-sql.ts';
import { runSql } from './run-sql.ts';
import { sqlGuard } from './sql-guard.ts';
import type { SqlUnitContext } from './sql-unit-context.ts';

const columns =
  'namespace_id, queue, scope_id::text as scope_id, paused_by::text as paused_by, reason, paused_at';

function pauseOf(row: SqlRow): QueuePause {
  const by = JSON.parse(String(row.paused_by)) as {
    kind: PrincipalKind;
    id: string | null;
    via: string;
  };
  return {
    namespaceId: row.namespace_id === null ? null : String(row.namespace_id),
    queue: String(row.queue),
    scopeId: row.scope_id === null ? null : String(row.scope_id),
    pausedBy: { kind: by.kind, id: by.id, via: by.via },
    reason: String(row.reason),
    pausedAt: decodeInstant(row.paused_at),
  };
}

/**
 * `kw_queue_pauses` of the control root (S-121): shared by PGlite and `pg`; only a deployment-scope
 * unit has this store. The key (namespace, queue, scope) treats nulls as equal, so one statement
 * upserts and one deletes the row of exactly that key.
 */
export function sqlQueuePauses(ctx: SqlUnitContext): QueuePauses {
  const table = `${quoteIdentifier(ctx.namespace.root)}.kw_queue_pauses`;
  return {
    list: async (queue) => {
      const rows = await sqlGuard(() =>
        runSql(ctx.db, {
          sql: `select ${columns} from ${table} where queue = $1::text order by namespace_id collate "C" nulls first, scope_id nulls first`,
          parameters: [queue],
        }),
      );
      return rows.map(pauseOf);
    },
    listAll: async (limit) => {
      checkListLimit(limit);
      const rows = await sqlGuard(() =>
        runSql(ctx.db, {
          sql: `select ${columns} from ${table} order by queue collate "C", namespace_id collate "C" nulls first, scope_id nulls first limit $1::integer`,
          parameters: [limit],
        }),
      );
      return rows.map(pauseOf);
    },
    pause: async (pause) => {
      ctx.writable();
      await sqlGuard(async () => {
        await runSql(ctx.db, {
          sql: `insert into ${table} (namespace_id, queue, scope_id, paused_by, reason, paused_at) values ($1::text, $2::text, $3::uuid, $4::jsonb, $5::text, $6::timestamptz) on conflict (namespace_id, queue, scope_id) do update set paused_by = excluded.paused_by, reason = excluded.reason, paused_at = excluded.paused_at`,
          parameters: [
            pause.namespaceId,
            pause.queue,
            pause.scopeId,
            JSON.stringify({
              kind: pause.pausedBy.kind,
              id: pause.pausedBy.id,
              via: pause.pausedBy.via,
            }),
            pause.reason,
            encodeInstant(pause.pausedAt),
          ],
        });
      });
    },
    resume: async (key) => {
      ctx.writable();
      const deleted = await sqlGuard(() =>
        runSql(ctx.db, {
          sql: `delete from ${table} where namespace_id is not distinct from $1::text and queue = $2::text and scope_id is not distinct from $3::uuid returning queue`,
          parameters: [key.namespaceId, key.queue, key.scopeId],
        }),
      );
      return deleted.length > 0;
    },
  };
}

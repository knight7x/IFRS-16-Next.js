import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sql } from 'drizzle-orm';
import { currencyCode } from '../lib/history';
import {
  normalized,
  pageSize,
  tidy,
  type FolderChange,
  type LeaseChange,
  type SaveRequest,
} from '../lib/portfolio';

// Deployments can apply this additive migration ahead of time. On an existing
// installation a first explicit portfolio save can initialise the same tables.
export const storageReady = sql`SELECT to_regclass('public.lease_portfolios') IS NOT NULL
  AND to_regclass('public.portfolio_leases') IS NOT NULL
  AND to_regclass('public.lease_versions') IS NOT NULL AS ready`;
export function setupStatements() {
  const source = readFileSync(join(process.cwd(), 'drizzle/0002_lease_portfolios.sql'), 'utf8');
  const parts = source.split('--> statement-breakpoint');
  if (parts.length !== 3) throw Error('Portfolio migration is incomplete');
  // Only static SQL from the bundled migration, with no request data.
  return [
    sql`SELECT pg_advisory_xact_lock(1616, 6)`,
    sql.raw(parts[0]),
    sql.raw(parts[1]),
    sql.raw(parts[2]),
  ] as const;
}
export const listStatement = (uid: string) => sql`
 SELECT p.id,p.name,p.entity_name AS "entityName",p.currency,
    count(l.id) FILTER (WHERE NOT l.archived)::int AS active,
    count(l.id) FILTER (WHERE l.archived)::int AS archived
 FROM public.lease_portfolios p LEFT JOIN public.portfolio_leases l ON l.portfolio_id=p.id
 WHERE p.user_id=${uid} GROUP BY p.id ORDER BY p.name_key,p.id`;

// Read only the current revision of each lease for a register. Earlier versions
// are requested one lease and one page at a time.
const current = sql`JOIN LATERAL (
  SELECT * FROM public.lease_versions v WHERE v.lease_id=l.id ORDER BY v.version DESC LIMIT 1
) v ON true`;
const columns = sql`l.id::text AS id,l.mode,l.archived,v.version,v.inputs AS draft,v.note,
  v.restored_from AS "restoredFrom",v.created_at AS "createdAt"`;
const owned = (uid: string) => sql`FROM public.lease_portfolios p JOIN public.portfolio_leases l
  ON l.portfolio_id=p.id AND p.user_id=${uid}`;
export const registerStatement = (uid: string, id: number) => sql`SELECT ${columns}
  ${owned(uid)} ${current} WHERE p.id=${id} ORDER BY v.created_at DESC,l.id DESC`;
export const versionsStatement = (uid: string, id: number, before?: number) => sql`SELECT ${columns}
  ${owned(uid)} JOIN public.lease_versions v ON v.lease_id=l.id
  WHERE l.id=${id} ${before === undefined ? sql`` : sql`AND v.version<${before}`}
  ORDER BY v.version DESC LIMIT ${pageSize + 1}`;

const link = sql`p.id AS "portfolioId",p.name,l.id AS "leaseId",v.version,
  v.inputs->>'leaseReference' AS reference,p.entity_name AS "entityName",p.currency`;
export function saveStatement(uid: string, { destination: to, mode, draft, note }: SaveRequest) {
  const body = JSON.stringify(draft);
  const code = currencyCode(draft);
  const key = normalized(draft.leaseReference);
  if (to.kind === 'append') {
    // The client must have opened this exact version. A stale tab cannot
    // silently overwrite somebody's newer work, even after an archive.
    return sql`WITH prior AS (
      SELECT ${link},v.inputs
      ${owned(uid)} ${current}
      WHERE l.id=${to.leaseId} AND NOT l.archived AND v.version=${to.version}
        AND p.currency=${code} AND p.entity_name=${draft.entityName}
        AND l.mode=${mode} AND l.reference_key=${key} AND v.inputs->>'leaseReference'=${draft.leaseReference}
    ), added AS (
      INSERT INTO public.lease_versions(lease_id,version,inputs,note)
      SELECT "leaseId",version+1,${body}::jsonb,${note} FROM prior
      WHERE inputs<>${body}::jsonb RETURNING version
    ) SELECT prior."portfolioId",prior.name,prior."leaseId",prior.reference,prior."entityName",prior.currency,
      added.version FROM prior LEFT JOIN added ON true`;
  }
  const target =
    to.kind === 'create'
      ? sql`INSERT INTO public.lease_portfolios(user_id,name,name_key,entity_name,currency)
      VALUES(${uid},${tidy(to.name)},${normalized(to.name)},${draft.entityName},${code})
      ON CONFLICT(user_id,name_key) DO NOTHING RETURNING *`
      : sql`SELECT * FROM public.lease_portfolios WHERE user_id=${uid}
        AND id=${to.portfolioId} AND entity_name=${draft.entityName} AND currency=${code}`;
  return sql`WITH target AS (${target}), contract AS (
    INSERT INTO public.portfolio_leases(portfolio_id,reference_key,mode)
    SELECT id,${key},${mode} FROM target
    ON CONFLICT(portfolio_id,reference_key) DO NOTHING RETURNING *
  ), first_version AS (
    INSERT INTO public.lease_versions(lease_id,version,inputs,note)
    SELECT id,1,${body}::jsonb,${note} FROM contract RETURNING *
  ) SELECT ${link} FROM target p JOIN contract l ON p.id=l.portfolio_id
    JOIN first_version v ON v.lease_id=l.id`;
}

export function leaseStatement(uid: string, change: LeaseChange) {
  const prior = sql`SELECT l.id,l.archived,v.version,v.inputs ${owned(uid)} ${current}
    WHERE l.id=${change.leaseId} AND v.version=${change.version}`;
  switch (change.kind) {
    case 'restore':
      return sql`WITH prior AS (${prior})
        INSERT INTO public.lease_versions(lease_id,version,inputs,note,restored_from)
        SELECT prior.id,prior.version+1,old.inputs,'',old.version
        FROM prior JOIN public.lease_versions old ON old.lease_id=prior.id
        WHERE NOT prior.archived AND old.version=${change.from} AND old.version<prior.version
          AND old.inputs<>prior.inputs RETURNING version`;
    case 'delete':
      return sql`WITH prior AS (${prior}) DELETE FROM public.portfolio_leases l
        USING prior WHERE prior.id=l.id AND prior.archived RETURNING l.id`;
    case 'archive':
    case 'unarchive':
      return sql`WITH prior AS (${prior}) UPDATE public.portfolio_leases l SET archived=NOT prior.archived
        FROM prior WHERE prior.id=l.id AND ${change.kind === 'archive' ? sql`NOT prior.archived` : sql`prior.archived`} RETURNING l.id`;
  }
}

export function folderStatement(uid: string, change: FolderChange) {
  const match = sql`user_id=${uid} AND id=${change.id} AND name=${change.previous}`;
  if (change.name === null)
    return sql`DELETE FROM public.lease_portfolios WHERE ${match}
    AND NOT EXISTS(SELECT 1 FROM public.portfolio_leases WHERE portfolio_id=${change.id}) RETURNING id`;
  const key = normalized(change.name);
  return sql`UPDATE public.lease_portfolios SET name=${tidy(change.name)},name_key=${key}
    WHERE ${match} AND NOT EXISTS(SELECT 1 FROM public.lease_portfolios
      WHERE user_id=${uid} AND id<>${change.id} AND name_key=${key}) RETURNING id`;
}

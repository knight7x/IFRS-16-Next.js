import { sql } from 'drizzle-orm';

export type Save = { entityName: string; calcType: string; currency?: string; inputs: object };

// Neon HTTP executes a batch in one transaction. Acquire the per-account
// lock in its own statement so subsequent statements see the preceding save.
export const lockHistory = (uid: string) => sql`SELECT pg_advisory_xact_lock(hashtextextended(${uid}, 0))`;

export function saveStatements(uid: string, data: Save) {
  const body = JSON.stringify(data.inputs);
  return [
    lockHistory(uid),
    sql`INSERT INTO calculations(user_id, entity_name, calc_type, currency, inputs, created_at)
 SELECT ${uid}, ${data.entityName}, ${data.calcType}, ${data.currency ?? null}, ${body}::json, clock_timestamp() AT TIME ZONE 'UTC'
 WHERE NOT EXISTS (
   SELECT 1 FROM (SELECT * FROM calculations WHERE user_id=${uid} ORDER BY created_at DESC, id DESC LIMIT 1) latest
   WHERE latest.entity_name IS NOT DISTINCT FROM ${data.entityName}
     AND latest.calc_type=${data.calcType} AND latest.currency IS NOT DISTINCT FROM ${data.currency ?? null}
     AND latest.inputs::jsonb=${body}::jsonb
 )`,
    sql`DELETE FROM calculations WHERE user_id=${uid} AND id IN
   (SELECT id FROM calculations WHERE user_id=${uid} ORDER BY created_at DESC, id DESC OFFSET 10)`,
  ] as const;
}
export const renameStatement = (uid: string, id: number, reference: string) => sql`UPDATE calculations
 SET inputs=jsonb_set(inputs::jsonb,'{leaseReference}',to_jsonb(${reference}::text),true)::json
 WHERE user_id=${uid} AND id=${id} AND json_typeof(inputs)='object' RETURNING id`;

export const deleteStatement = (uid: string, id: number) => sql`DELETE FROM calculations
 WHERE user_id=${uid} AND id=${id} RETURNING id`;

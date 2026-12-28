'use server';

import { getDb } from '@/db';
import { calculations } from '@/db/schema';
import { desc, eq, type SQL } from 'drizzle-orm';
import { lockHistory, saveStatements, renameStatement, deleteStatement } from '@/db/history';

import { accountId } from '@/lib/serverAccount';

export async function saveCalculation(data: {
  entityName: string;
  calcType: string;
  currency?: string;
  inputs: object;
  results?: unknown;
}) {
  const userId = await accountId();
  if (!userId) return false;
  if (
    !['lessee', 'lessor', 'saleandleaseback'].includes(data.calcType) ||
    typeof data.entityName !== 'string' ||
    data.entityName.length > 255 ||
    !data.inputs ||
    typeof data.inputs !== 'object' ||
    Array.isArray(data.inputs) ||
    (data.currency !== undefined && (typeof data.currency !== 'string' || data.currency.length > 100)) ||
    ('leaseReference' in data.inputs &&
      (typeof data.inputs.leaseReference !== 'string' || data.inputs.leaseReference.length > 255))
  )
    throw new Error('Invalid calculation.');
  const db = getDb();
  const [lock, insert, trim] = saveStatements(userId, data);
  await db.batch([db.execute(lock), db.execute(insert), db.execute(trim)]);
  return true;
}

async function change(id: number, statement: (uid: string) => SQL) {
  const uid = await accountId();
  if (!uid || !Number.isSafeInteger(id) || id <= 0) return false;
  const db = getDb();
  const [, result] = await db.batch([db.execute(lockHistory(uid)), db.execute(statement(uid))]);
  return result.rows.length === 1;
}
export async function renameCalculation(id: number, reference: string) {
  if (typeof reference !== 'string' || !reference.trim() || reference.trim().length > 255) return false;
  return change(id, (uid) => renameStatement(uid, id, reference.trim()));
}
export async function deleteCalculation(id: number) {
  return change(id, (uid) => deleteStatement(uid, id));
}

export async function getCalculations() {
  const userId = await accountId();
  if (!userId) return [];
  const db = getDb();
  const uid = userId;

  const data = await db
    .select({
      id: calculations.id,
      entityName: calculations.entityName,
      currency: calculations.currency,
      inputs: calculations.inputs,
      calcType: calculations.calcType,
      createdAt: calculations.createdAt,
    })
    .from(calculations)
    .where(eq(calculations.userId, uid))
    .orderBy(desc(calculations.createdAt), desc(calculations.id))
    .limit(10);
  return data;
}

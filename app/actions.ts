'use server';

import { getDb } from '@/db';
import { calculations } from '@/db/schema';
import { desc, eq, notInArray, and } from 'drizzle-orm';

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
    typeof data.inputs !== 'object'
  )
    throw new Error('Invalid calculation.');
  const db = getDb();
  const uid = userId;

  await db.insert(calculations).values({
    userId: uid,
    entityName: data.entityName,
    calcType: data.calcType,
    currency: data.currency,
    inputs: data.inputs,
    results: null, // Recompute from inputs so older schedules receive calculation fixes.
  });

  // Keep only the last 10 calculations for this user
  const latestCalcs = db
    .select({ id: calculations.id })
    .from(calculations)
    .where(eq(calculations.userId, uid))
    .orderBy(desc(calculations.createdAt), desc(calculations.id))
    .limit(10);

  // The subquery shares the delete's snapshot, including concurrent saves.
  await db
    .delete(calculations)
    .where(and(eq(calculations.userId, uid), notInArray(calculations.id, latestCalcs)));

  return true;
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

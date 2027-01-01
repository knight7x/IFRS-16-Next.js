'use server';

import type { SQL } from 'drizzle-orm';
import { getDb } from '@/db';
import { lockHistory } from '@/db/history';
import {
  storageReady,
  setupStatements,
  listStatement,
  registerStatement,
  versionsStatement,
  saveStatement,
  leaseStatement,
  folderStatement,
} from '@/db/portfolios';
import { accountId } from '@/lib/serverAccount';
import { run } from '@/lib/workspace';
import {
  type Lease,
  type Portfolio,
  type LeaseLink,
  type SaveRequest,
  type SaveResult,
  type LeaseChange,
  type FolderChange,
  prepareSave,
  validId,
  validChange,
  validName,
} from '@/lib/portfolio';

// Derive ownership from the session on every request. The extra identity check
// rejects a stale workspace if a different account has signed in in another tab.
async function owner(expected: string) {
  const uid = await accountId();
  return uid && uid === expected ? uid : null;
}
type Database = ReturnType<typeof getDb>;
async function ready(db: Database) {
  return (await db.execute(storageReady)).rows[0]?.ready === true;
}
async function write(db: Database, uid: string, statement: SQL) {
  try {
    const [, result] = await db.batch([db.execute(lockHistory(uid)), db.execute(statement)]);
    return result.rows;
  } catch {
    // Driver errors can include the full SQL input and the user's lease details.
    throw new Error('Could not confirm the portfolio change.');
  }
}
export async function listPortfolios(expected: string): Promise<Portfolio[] | null> {
  const uid = await owner(expected);
  if (!uid) return null;
  const db = getDb();
  if (!(await ready(db))) return [];
  return (await db.execute<Portfolio>(listStatement(uid))).rows;
}
async function readLeases(statement: SQL) {
  const { rows } = await getDb().execute<Lease>(statement);
  return rows.map((row) => ({ ...row, createdAt: new Date(row.createdAt) }));
}
export async function readPortfolio(expected: string, id: number) {
  const uid = await owner(expected);
  if (!uid || !validId(id)) return null;
  return readLeases(registerStatement(uid, id));
}
export async function readVersions(expected: string, id: number, before?: number) {
  const uid = await owner(expected);
  if (!uid || !validId(id) || (before !== undefined && !validId(before))) return null;
  return readLeases(versionsStatement(uid, id, before));
}
export async function saveLease(expected: string, input: SaveRequest): Promise<SaveResult> {
  const uid = await owner(expected);
  if (!uid) return { error: 'Sign in again and reopen this calculation.' };
  const data = prepareSave(input);
  if (!data) return { error: 'Check the entity, lease reference, currency and portfolio details.' };
  try {
    run(data.mode, data.draft);
  } catch {
    return { error: 'Open the calculation, review its inputs and calculate the schedule again.' };
  }
  const db = getDb();
  if (data.destination.kind === 'create' && !(await ready(db))) {
    try {
      const [lock, portfolios, leases, versions] = setupStatements();
      await db.batch([db.execute(lock), db.execute(portfolios), db.execute(leases), db.execute(versions)]);
    } catch {
      return {
        error:
          'Portfolio storage could not be set up. Your calculation is unchanged. Try again or contact support.',
      };
    }
  }
  const [record] = await write(db, uid, saveStatement(uid, data));
  if (!record) {
    if (data.destination.kind === 'create')
      return {
        error: 'You already have a portfolio with this name. Choose it from the list or enter another name.',
      };
    if (data.destination.kind === 'add')
      return {
        error:
          'Check the portfolio and lease reference, including archived leases. To revise an existing lease, open it from Portfolios.',
      };
    return {
      error: 'This lease has changed or is no longer available. Reopen its latest version from Portfolios.',
    };
  }
  if (!record.version)
    return {
      error: 'The inputs match the current version. Change the lease inputs before saving another version.',
    };
  return { link: record as LeaseLink };
}
export async function changeLease(expected: string, change: LeaseChange) {
  const uid = await owner(expected);
  if (!uid || !validChange(change)) return false;
  return (await write(getDb(), uid, leaseStatement(uid, change))).length === 1;
}
export async function changePortfolio(expected: string, change: FolderChange) {
  const uid = await owner(expected);
  if (
    !uid ||
    !change ||
    !validId(change.id) ||
    !validName(change.previous) ||
    (change.name !== null && !validName(change.name))
  )
    return false;
  return (await write(getDb(), uid, folderStatement(uid, change))).length === 1;
}

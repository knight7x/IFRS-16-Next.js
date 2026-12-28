import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from 'pglite-2';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { SQL } from 'drizzle-orm';
import { saveStatements, deleteStatement, renameStatement } from '../db/history';

test('History keeps ten distinct recent saves per owner and scopes changes to that owner', async () => {
  const pg = new PGlite();
  const dialect = new PgDialect();
  const execute = async (...statements: SQL[]) =>
    pg.transaction(async (tx) => {
      let changed = 0;
      for (const s of statements) {
        const { sql, params } = dialect.sqlToQuery(s);
        changed = (await tx.query(sql, params)).rows.length;
      }
      return changed;
    });
  const save = (uid: string, i: number) =>
    execute(
      ...saveStatements(uid, {
        entityName: 'Acme',
        calcType: 'lessee',
        inputs: { term: '4', leaseReference: 'Test ' + i },
      }),
    );
  try {
    await pg.exec(readFileSync('drizzle/0000_clear_mole_man.sql', 'utf8'));
    await pg.exec("INSERT INTO calculations(calc_type,inputs) VALUES ('lessee','{}')");
    await save('other', 0);
    for (let i = 0; i < 12; i++) await save('one', i);
    await save('one', 11);
    const list = async () =>
      (
        await pg.query<{ id: number; inputs: { term: string; leaseReference: string } }>(
          "SELECT id,inputs FROM calculations WHERE user_id='one' ORDER BY created_at DESC,id DESC",
        )
      ).rows;
    const rows = await list();
    assert.equal(rows.length, 10);
    assert.equal(rows[9].inputs.leaseReference, 'Test 2');
    const id = rows[0].id;
    assert.equal(await execute(renameStatement('other', id, 'changed')), 0);
    assert.equal(await execute(deleteStatement('other', id)), 0);
    assert.equal((await list())[0].inputs.leaseReference, 'Test 11');
    assert.equal(await execute(renameStatement('one', id, "Plant's west wing")), 1);
    assert.deepEqual((await list())[0].inputs, { leaseReference: "Plant's west wing", term: '4' });
    assert.equal(await execute(deleteStatement('one', id)), 1);
    assert.equal((await list()).length, 9);
    assert.equal((await pg.query('SELECT * FROM calculations')).rows.length, 11);
  } finally {
    await pg.close();
  }
});

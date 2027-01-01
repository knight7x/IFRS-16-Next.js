import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from 'pglite-2';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { SQL } from 'drizzle-orm';
import { lockHistory, saveStatements } from '../db/history';
import {
  setupStatements,
  storageReady,
  listStatement,
  registerStatement,
  versionsStatement,
  saveStatement,
  leaseStatement,
  folderStatement,
} from '../db/portfolios';
import {
  prepareSave,
  changedInputs,
  validChange,
  pageSize,
  type Lease,
  type LeaseLink,
  type SaveRequest,
  type Portfolio,
  type Destination,
} from '../lib/portfolio';
import { scenarios, scenarioDraft, starter } from '../lib/scenarios';
import { run, type Draft } from '../lib/workspace';
import { prepareDisclosure } from '../lib/disclosures';

const entityName = "Client's office";
function request(destination: Destination, ref = 'Unit 12', rent = '10000'): SaveRequest {
  return {
    destination,
    mode: 'lessee',
    draft: { ...scenarioDraft(starter.lessee), entityName, leaseReference: ref, leasePayment: rent },
    note: 'Rent ' + rent,
  };
}
const create: Destination = { kind: 'create', name: "Property '27" };
test('portfolio inputs cover all calculators and reject missing identity and malformed changes', () => {
  for (const example of scenarios) {
    const draft = { ...scenarioDraft(example), entityName, leaseReference: 'Unit 12' };
    const data = prepareSave({ ...request(create), mode: example.mode, draft });
    assert.ok(data, example.key);
    assert.deepEqual(run(example.mode, data.draft).kpis, run(example.mode, draft).kpis);
  }
  const input = request(create);
  assert.match(
    prepareSave({ ...input, draft: { ...input.draft, currency: 'PKR' } })!.draft.currency,
    /^PKR /,
  );
  const invalid: Draft[] = [
    { currency: 'not a currency' },
    { leaseReference: ' ' },
    { entityName: '' },
    { entityName: 'Company Limited' },
    { x: 'a'.repeat(241000) },
    { constructor: 'bad' },
  ];
  for (const patch of invalid) {
    assert.equal(prepareSave({ ...input, draft: { ...input.draft, ...patch } }), undefined);
  }
  assert.equal(prepareSave({ ...input, note: 'x'.repeat(501) }), undefined);
  assert.equal(prepareSave(request({ kind: 'append', leaseId: -1, version: 1 })), undefined);
  assert.equal(validChange({ kind: 'restore', from: 2, leaseId: 1, version: 2 }), false);
  assert.deepEqual(
    changedInputs(input.draft, { ...input.draft, ibr: '6' }).map((x) => [x.label, x.before, x.after]),
    [['Annual discount rate (%)', '10', '6']],
  );
});

test('isolated Postgres stores versions separately from recent history and protects account boundaries', async () => {
  const pg = new PGlite();
  const dialect = new PgDialect();
  const exec = async <T = unknown>(...queries: SQL[]) =>
    pg.transaction(async (tx) => {
      let rows: T[] = [];
      for (const q of queries) {
        const { sql, params } = dialect.sqlToQuery(q);
        rows = (await tx.query<T>(sql, params)).rows;
      }
      return rows;
    });
  const save = async (uid: string, data: SaveRequest) =>
    (await exec<LeaseLink>(lockHistory(uid), saveStatement(uid, prepareSave(data)!)))[0];
  const list = () => exec<Portfolio>(listStatement('one'));
  try {
    await pg.exec(readFileSync('drizzle/0000_clear_mole_man.sql', 'utf8'));
    await exec(...saveStatements('two', { calcType: 'lessee', entityName, inputs: { original: true } }));
    assert.deepEqual(await exec(storageReady), [{ ready: false }]);
    await exec(...setupStatements());
    const a = await save('one', request(create)),
      b = await save('two', request(create));
    await exec(...setupStatements());
    assert.deepEqual(await exec(storageReady), [{ ready: true }]);
    assert.notEqual(a.portfolioId, b.portfolioId);
    assert.equal(a.version, 1);
    assert.equal(a.entityName, entityName);
    const add: Destination = { kind: 'add', portfolioId: a.portfolioId };
    const append: Destination = { kind: 'append', leaseId: a.leaseId, version: 1 };
    assert.equal(await save('one', request(create)), undefined);
    assert.equal(await save('one', request(add, ' UnIT  12 ')), undefined);
    assert.equal(await save('two', request(add, 'other')), undefined);
    assert.equal(await save('two', request(append, 'Unit 12', '500')), undefined);
    const wrong: Draft[] = [{ currency: 'EUR — Euro' }, { entityName: 'Other' }];
    for (const patch of wrong) {
      const other = request(add, 'Unit 25');
      assert.equal(await save('one', { ...other, draft: { ...other.draft, ...patch } }), undefined);
    }
    assert.equal((await save('one', request(append))).version, null);
    const second = await save('one', request(append, 'Unit 12', '11000'));
    assert.equal(second.version, 2);
    assert.equal(await save('one', request(append, 'Unit 12', '12000')), undefined);
    const leaseId = a.leaseId;
    const prior = (uid: string) => exec<Lease>(versionsStatement(uid, leaseId));
    assert.deepEqual(await prior('two'), []);
    assert.deepEqual(await exec(registerStatement('two', a.portfolioId)), []);
    assert.deepEqual(
      (await prior('one')).map((v) => v.draft.leasePayment),
      ['11000', '10000'],
    );
    const restore = { kind: 'restore', leaseId, version: 2, from: 1 } as const;
    assert.deepEqual(await exec(leaseStatement('two', restore)), []);
    assert.deepEqual(await exec(leaseStatement('one', restore)), [{ version: 3 }]);
    assert.deepEqual(await exec(leaseStatement('one', restore)), []);
    const versions = await prior('one');
    assert.equal(versions[0].restoredFrom, 1);
    assert.deepEqual(versions[0].draft, versions[2].draft);
    for (let i = 1; i <= 14; i++) {
      await save('one', request(add, 'Other ' + i));
      await exec(...saveStatements('one', { calcType: 'lessee', entityName, inputs: { i } }));
    }
    const rows = await exec<Lease>(registerStatement('one', a.portfolioId));
    assert.equal(rows.length, 15);
    assert.equal(
      prepareDisclosure(rows, { date: '2026-12-31', compare: false }).current.contracts.length,
      15,
    );
    assert.equal((await list())[0].active, 15);
    assert.equal((await pg.query('SELECT * FROM calculations')).rows.length, 11);
    for (let version = 3; version <= pageSize + 2; version++) {
      await save('one', request({ ...append, version }, 'Unit 12', String(10000 + version)));
    }
    const latest = await prior('one');
    assert.equal(latest.length, pageSize + 1);
    const tail = await exec<Lease>(versionsStatement('one', leaseId, latest[pageSize - 1].version));
    assert.deepEqual(
      tail.map((r) => r.version),
      [3, 2, 1],
    );
    const current = { leaseId, version: latest[0].version };
    const update = (kind: 'delete' | 'archive' | 'unarchive', user = 'one') =>
      exec(leaseStatement(user, { kind, ...current }));
    assert.deepEqual(await update('delete'), []);
    assert.deepEqual(await update('archive', 'two'), []);
    assert.equal((await update('archive')).length, 1);
    assert.equal((await list())[0].archived, 1);
    assert.equal(await save('one', request({ ...append, ...current }, 'Unit 12', '15000')), undefined);
    assert.deepEqual(await exec(leaseStatement('one', { ...restore, ...current })), []);
    assert.deepEqual(await update('delete', 'two'), []);
    assert.equal((await update('unarchive')).length, 1);
    await update('archive');
    assert.equal((await update('delete')).length, 1);
    assert.deepEqual(await prior('one'), []);
    assert.equal((await list())[0].active, 14);
    const folder = { id: a.portfolioId, previous: a.name };
    assert.deepEqual(await exec(folderStatement('one', { ...folder, name: null })), []);
    assert.deepEqual(await exec(folderStatement('two', { ...folder, name: 'Changed' })), []);
    assert.equal((await exec(folderStatement('one', { ...folder, name: 'Changed' }))).length, 1);
    assert.equal((await list())[0].name, 'Changed');
    assert.equal((await exec<Portfolio>(listStatement('two')))[0].name, b.name);
    assert.equal((await exec<Lease>(versionsStatement('two', b.leaseId))).length, 1);
  } finally {
    await pg.close();
  }
});

import type { WorkBook } from 'xlsx';
import type { Schedule } from '../types';
import { calc, height, input, rate, ref, type Sheet } from './sheet';
import { movements } from './measurement';
import type { Review } from './review';

export function supporting(
  book: WorkBook,
  p: string,
  s: Schedule,
  metrics: Record<string, string>,
  review: Review,
) {
  const get = (tab: string) => book.Sheets[p + tab];
  const cell = (tab: string, addr: string) => ref(p + tab, addr);
  const changes = get('Changes');
  if (changes) {
    if (s.work) movements(changes);
    else calc(changes, 'D2', 'SUM(B2:C2)');
  }
  if (s.rentalRows) {
    const rows = s.rentalRows,
      size = rows.length,
      last = size + 1;
    const lessor = !!s.lessor;
    const title = lessor ? 'Rental income' : 'Rent expense';
    const rent = get(title);
    const change = s.lessor?.change;
    const original = s.lessor?.originalRent ?? rows;
    const even = original.every((r) => Math.abs(r.income - original[0].income) < 1e-8);
    const key = lessor ? 'F' : 'D',
      incentive = lessor ? 'D' : 'F';
    const revised = change?.kind === 'operating' ? rows.findIndex((r) => r.start === change.date) : -1;
    if (lessor && revised < 0) {
      const initial = get('Initial measurement');
      calc(initial, 'B2', `SUM(${cell(title, 'E2:E' + last)})`);
      calc(initial, 'B3', '-' + cell(title, 'D2'));
    }
    if (revised > 0) {
      const initial = get('Initial measurement'),
        x = revised + 2;
      calc(initial, 'B8', cell(title, 'C' + x));
      calc(
        initial,
        'B9',
        `(SUM(${cell(title, 'E' + x + ':E' + last)})-${cell(title, 'D' + x)}-B8)/${size - revised}`,
      );
    }
    rows.forEach((r, i) => {
      const x = i + 2;
      if (i) calc(rent, 'C' + x, 'G' + (x - 1));
      input(rent, 'E' + x);
      if (!lessor) calc(rent, 'D' + x, `(SUM(E$2:E$${last})-SUM(F$2:F$${last})-C$2)/${size}`);
      else if (revised > 0 && i >= revised) calc(rent, 'F' + x, cell('Initial measurement', '$B$9'));
      else if (even) calc(rent, 'F' + x, cell('Initial measurement', '$B$4') + '/' + original.length);
      else {
        const net = get('Initial measurement').B4.v;
        if (net) {
          rent['H' + x] = { t: 'n', v: r.income / net, z: rate };
          rent.H1 = { t: 's', v: 'Benefit share' };
          rent['!ref'] = 'A1:H' + last;
          if (rent['!cols']!.length === 7) rent['!cols']!.push({ wch: 19 });
          calc(rent, 'F' + x, cell('Initial measurement', '$B$4') + '*H' + x);
        }
      }
      calc(rent, 'G' + x, `C${x}+${key}${x}+${incentive}${x}-E${x}`);
    });
    review.compare(
      p + title,
      'Rent balance at expiry',
      cell(title, 'G' + last),
      rows.at(-1)!.closing,
      `COUNT(${cell(title, 'E2:E' + last)})=${size}`,
    );
  }
  if (s.rouRows.length) {
    const a = s.rouRows;
    const title = s.lessor
      ? s.lessor.fair
        ? 'Investment property'
        : 'Depreciation'
      : s.classification === 'financing'
        ? 'Original asset'
        : 'ROU asset';
    const asset = get(title),
      operating = !!s.lessor;
    const adjusted = asset.D1.v === 'P&L movement';
    const close = operating ? 'F' : adjusted ? 'F' : 'D';
    const initial = metrics.initialROU ?? metrics.initialCarrying ?? metrics.assetRetained;
    // Keep assessed amounts, residual values and non-linear charges as engine inputs.
    const straight =
      !!initial &&
      !operating &&
      !s.modData &&
      !s.sale?.change &&
      !adjusted &&
      Math.abs(a.at(-1)!.closing) < 1e-7 &&
      a.every((r) => Math.abs(r.depreciation - a[0].depreciation) < 1e-7);
    a.forEach((r, i) => {
      const x = i + 2;
      if (i === 0 && initial) calc(asset, 'B2', initial);
      if (i > 0 && Math.abs(r.opening - a[i - 1].closing) < 1e-7) calc(asset, 'B' + x, close + (x - 1));
      if (straight) calc(asset, 'C' + x, 'B$2/' + a.length);
      calc(asset, close + x, `B${x}-C${x}` + (operating ? `-D${x}+E${x}` : adjusted ? `+D${x}+E${x}` : ''));
    });
    review.compare(p + title, 'Final asset balance', cell(title, close + (a.length + 1)), a.at(-1)!.closing);
    review.compare(
      p + title,
      'Total depreciation',
      'SUM(' + cell(title, 'C2:C' + (a.length + 1)) + ')',
      a.reduce((n, r) => n + r.depreciation, 0),
    );
  }
  function rows(name: string, fn: (ws: Sheet, x: number) => void) {
    const ws = get(name);
    if (ws) {
      const n = height(ws);
      for (let i = 2; i <= n; i++) fn(ws, i);
    }
  }
  const starts = (s.work?.upfrontExtra ? 1 : 0) + (s.incentives ? 1 : 0);
  const hasEnd = s.liabilityRows.some((r) => r.terminal);
  let period = 0;
  rows('Cash flows', (sheet, r) => {
    if (r > starts + 1 && sheet['B' + r].v !== 'Termination') {
      const n = period + 2;
      if (s.rentalRows) calc(sheet, 'C' + r, cell('Rent expense', 'E' + n));
      else {
        const debt = s.liabilityRows[period];
        const changed = s.work!.changes.length > 0;
        const advance =
          period === 0
            ? cell('Inputs', 'F2')
            : changed
              ? cell('Lease liability', (hasEnd ? 'K' : 'J') + n)
              : null;
        calc(sheet, 'C' + r, cell('Lease liability', 'D' + n) + (advance ? '+' + advance : ''));
        if (hasEnd) calc(sheet, 'D' + r, cell('Lease liability', 'F' + n));
        if (!debt) throw new Error('Missing cash flow period');
      }
      period++;
    }
    calc(sheet, 'J' + r, `SUM(C${r}:D${r})+F${r}+I${r}`);
  });
  rows('Cash movements', (sheet, r) => {
    calc(sheet, 'H' + r, `ROUND(B${r}+SUM(D${r}:G${r}),2)`);
    calc(sheet, 'K' + r, `SUM(H${r}:J${r})`);
  });
  rows('Allocation', (sheet, r) => {
    calc(sheet, 'D' + r, `B${r}-C${r}`);
    calc(sheet, 'F' + r, `D${r}-E${r}`);
  });
  rows('Restoration', (sheet, r) => {
    const row = s.work!.provision[r - 2];
    if (r === 2) calc(sheet, 'B2', cell('Initial measurement', 'B10'));
    else calc(sheet, 'B' + r, 'F' + (r - 1));
    if (row.closing === 0) calc(sheet, 'E' + r, `B${r}+C${r}-D${r}`);
    calc(sheet, 'F' + r, `B${r}+C${r}-D${r}-E${r}`);
  });
  rows('Payment split', (sheet, r) => calc(sheet, 'F' + r, `ROUND(SUM(B${r}:E${r}),2)`));
  rows('Variable rent', (sheet, r) => {
    calc(sheet, 'F' + r, 'ROUND(' + cell('Lease liability', 'E' + r) + ',2)');
    calc(sheet, 'G' + r, `ROUND(E${r}-F${r},2)`);
  });
  rows('Buyer operating lease', (sheet, r) => {
    const buyer = s.sale!;
    if (r > 2) {
      calc(sheet, 'F' + r, `F${r - 1}+C${r}-B${r}`);
      calc(sheet, 'H' + r, `H${r - 1}-G${r}`);
    }
    const n = buyer.buyerRent!.length;
    calc(
      sheet,
      'C' + r,
      `(SUM(B$2:B$${n + 1})+ROUND(${cell('Initial measurement', get('Initial measurement').A4.v === 'PV of market rent' ? '$B$6' : '$B$5')},2))/${n}`,
    );
  });
}

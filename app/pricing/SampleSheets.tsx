'use client';

import { useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { formatNumber } from '@/lib/formatters';

type SheetPreview = {
  name: string;
  columns: string[];
  rows: { year: string; amounts: number[] }[];
  explanation: string;
};

export default function SampleSheets({ sheets }: { sheets: SheetPreview[] }) {
  const [index, select] = useState(0);
  const sheet = sheets[index];
  return (
    <div className="price-sheets">
      <div className="price-sheet-head">
        <span>
          <FileSpreadsheet size={16} aria-hidden /> OFF-001 · Head office
        </span>
        <span>USD</span>
      </div>
      <table>
        <caption className="sr-only">Orchard Limited · {sheet.name} · USD</caption>
        <thead>
          <tr>
            <th scope="col">Year</th>
            {sheet.columns.map((label) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sheet.rows.map(({ year, amounts }) => (
            <tr key={year}>
              <th scope="row">{year}</th>
              {amounts.map((v, i) => (
                <td key={i}>{formatNumber(v)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="price-sheet-switch" role="group" aria-label="Preview a worksheet">
        {sheets.map((s, i) => (
          <button key={s.name} type="button" aria-pressed={index === i} onClick={() => select(i)}>
            {s.name}
          </button>
        ))}
      </div>
      <p aria-live="polite">{sheet.explanation}</p>
    </div>
  );
}

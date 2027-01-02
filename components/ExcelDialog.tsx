'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, FileSpreadsheet, Sheet, X } from 'lucide-react';
import type { Schedule } from '@/lib/types';
import type { Disclosure } from '@/lib/disclosures';
import type { Draft } from '@/lib/workspace';
import PlanPreview from './PlanPreview';
import { formatDisplayDate } from '@/lib/formatters';

export type ExportSource = { schedule: Schedule; draft: Draft } | { note: Disclosure; narrative: string };

export default function ExcelDialog({ source, onClose }: { source: ExportSource; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState<'paper' | 'values'>();
  const [error, setError] = useState('');
  const disclosure = 'note' in source;
  const date = disclosure ? source.note.current.date : source.draft.reportingDate;
  const title = disclosure
    ? 'Lease disclosures'
    : source.draft.leaseReference?.trim() || source.schedule.title;
  const currency = disclosure ? source.note.currency : source.schedule.currency.split(/\s/)[0];
  useEffect(() => {
    const dialog = ref.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  async function download(kind: 'paper' | 'values') {
    if (pending) return;
    setPending(kind);
    setError('');
    try {
      if (kind === 'paper') {
        const [{ workpaper, disclosurePaper }, { save }] = await Promise.all([
          import('@/lib/workpapers'),
          import('@/lib/workpapers/output'),
        ]);
        if (!ref.current?.open) return;
        if ('note' in source) {
          save(
            disclosurePaper(source.note, source.narrative),
            'IFRS16-Disclosure-workpaper-' + source.note.current.date + '.xlsx',
          );
        } else {
          const { schedule: s, draft: d } = source;
          save(
            workpaper(s, d.entityName, d.reportingDate, d.leaseReference),
            'IFRS16-Workpaper-' + s.classification + '-' + s.commencementDate + '.xlsx',
          );
        }
      } else if ('note' in source) {
        const { downloadDisclosure } = await import('@/lib/disclosureExport');
        if (!ref.current?.open) return;
        downloadDisclosure(source.note, source.narrative);
      } else {
        const { download } = await import('@/lib/export');
        if (!ref.current?.open) return;
        download(source.schedule, source.draft.entityName, source.draft.reportingDate);
      }
      onClose();
    } catch {
      setPending(undefined);
      setError('Excel could not be generated. Check the reporting period and try again.');
    }
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="export-title"
      className="case-picker excel-dialog"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div>
        <div className="case-head">
          <h2 id="export-title">Export to Excel</h2>
          <button type="button" className="icon-action" onClick={onClose} aria-label="Close export">
            <X aria-hidden size={19} />
          </button>
        </div>
        <p className="excel-context">
          {[title, currency, date && formatDisplayDate(date)].filter(Boolean).join(' · ')}
        </p>
        <div className="excel-options" aria-busy={!!pending}>
          <button type="button" disabled={!!pending} onClick={() => void download('paper')}>
            <FileSpreadsheet size={23} aria-hidden />
            <span>
              <strong>Formula workpaper</strong>
              {disclosure
                ? 'Trace each period’s totals to individual contracts. Check the figures against the original disclosure.'
                : 'Review linked schedules, test inputs and check each journal entry. Postings and reporting extracts stay fixed.'}
            </span>
            <Download size={18} aria-hidden />
          </button>
          <button type="button" disabled={!!pending} onClick={() => void download('values')}>
            <Sheet size={23} aria-hidden />
            <span>
              <strong>Values only</strong>Keep a fixed copy of the calculated figures without Excel formulas.
            </span>
            <Download size={18} aria-hidden />
          </button>
        </div>
        <div className="excel-context excel-price-preview">
          <span role="status">
            {pending ? 'Preparing your workbook…' : 'Both files are generated in this browser.'}
          </span>
          {!pending && (
            <PlanPreview className="guide-link" plan={disclosure ? 'professional' : 'single'} fromExport>
              Preview plans
            </PlanPreview>
          )}
        </div>
        {error && (
          <p className="excel-context" role="alert">
            {error}
          </p>
        )}
      </div>
    </dialog>
  );
}

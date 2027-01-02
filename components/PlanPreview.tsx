'use client';

import { useLayoutEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, Download, FileSpreadsheet, FolderOpen, X } from 'lucide-react';
import {
  monthlyEquivalent,
  proposed,
  sampleUrl,
  yearlySaving,
  type Interval,
  type WorkpaperPlan,
} from '@/lib/pricing';

type BillingProps = { interval: Interval; change: (value: Interval) => void };

export function BillingChoice({ interval, change }: BillingProps) {
  return (
    <div className="price-cycle" role="group" aria-label="Professional billing">
      <button type="button" aria-pressed={interval === 'monthly'} onClick={() => change('monthly')}>
        Monthly
      </button>
      <button type="button" aria-pressed={interval === 'annual'} onClick={() => change('annual')}>
        Annual <span>Save ${yearlySaving}</span>
      </button>
    </div>
  );
}

type PreviewProps = {
  plan: WorkpaperPlan;
  interval?: Interval;
  fromExport?: boolean;
  className: string;
  children: ReactNode;
};
export default function PlanPreview({ children, className, ...props }: PreviewProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && <PlanDialog {...props} close={() => setOpen(false)} />}
    </>
  );
}
function PlanDialog({
  plan,
  interval = 'monthly',
  fromExport,
  close,
}: Omit<PreviewProps, 'children' | 'className'> & { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [choice, choose] = useState(plan);
  const [cycle, setCycle] = useState(interval);
  // Close before React detaches the dialog so the browser can restore focus to the trigger.
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = previous;
    };
  }, []);
  const single = choice === 'single';
  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={title}
      className="case-picker plan-modal"
      onCancel={(e) => {
        e.stopPropagation(); // Escape must leave an underlying Excel dialog open.
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="case-head">
          <h2 id={title}>Workpaper plans</h2>
          <button type="button" aria-label="Close plan preview" className="icon-action" onClick={close}>
            <X size={19} aria-hidden />
          </button>
        </div>
        <div className="plan-modal-body">
          <p className="plan-modal-note">
            Proposed prices in USD. All current features remain free during the preview.
          </p>
          <fieldset>
            <legend className="sr-only">Preview a plan</legend>
            {(['single', 'professional'] as const).map((option) => {
              const one = option === 'single';
              const Icon = one ? FileSpreadsheet : FolderOpen;
              return (
                <label key={option}>
                  <input
                    type="radio"
                    name={title}
                    value={option}
                    checked={option === choice}
                    onChange={() => choose(option)}
                  />
                  <Icon size={20} aria-hidden />
                  <span>
                    <strong>{one ? 'Single lease' : 'Professional'}</strong>
                    <small>{one ? 'One formula workpaper' : 'Unlimited workpapers and portfolios'}</small>
                  </span>
                  <span className="plan-option-price">
                    ${one ? proposed.single : proposed[cycle]}
                    <small>{one ? 'one time' : cycle === 'annual' ? 'per year' : 'per month'}</small>
                  </span>
                </label>
              );
            })}
          </fieldset>
          {!single && <BillingChoice interval={cycle} change={setCycle} />}
          <div className="plan-summary" aria-live="polite" aria-atomic="true">
            <p>
              {single ? (
                'Trace one lease from its payment inputs to the schedule and journal checks. No subscription.'
              ) : cycle === 'annual' ? (
                <>
                  At ${proposed.annual} a year, Professional works out to ${monthlyEquivalent} a month. You
                  save ${yearlySaving} over 12 monthly payments.
                </>
              ) : (
                <>
                  The proposed ${proposed.monthly} monthly plan includes saved versions and combined
                  disclosure notes for multiple leases.
                </>
              )}
            </p>
            <strong>Nothing to pay today. Checkout is closed.</strong>
          </div>
          <div className="plan-modal-actions">
            <a className="primary" href={sampleUrl} download>
              <Download size={17} aria-hidden />
              Download free sample
            </a>
            <button className="secondary" type="button" onClick={close}>
              {fromExport ? 'Back to export' : 'Back to plans'}
            </button>
          </div>
          {fromExport && (
            <a href="/pricing" target="_blank" rel="noopener noreferrer" className="guide-link">
              Compare all plans <span className="sr-only">(opens in a new tab)</span>
              <ArrowUpRight size={15} aria-hidden />
            </a>
          )}
        </div>
      </div>
    </dialog>,
    document.body,
  );
}

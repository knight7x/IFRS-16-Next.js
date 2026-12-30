'use client';
import { createContext, useContext } from 'react';
import { Building, CalendarClock, ChevronDown, SlidersHorizontal } from 'lucide-react';
import type { Draft } from '@/lib/workspace';
import type { Mode, Period } from '@/lib/types';
import { displayAmount, optionsSummary, type PreviewField } from '@/lib/preview';
import { formatDisplayDate } from '@/lib/formatters';

export const FormContext = createContext<{
  core: PreviewField[];
  periods: Period[];
  invalid?: string;
  message?: string;
  data: Draft;
  set: (name: string, value: string) => void;
}>({
  core: [],
  periods: [],
  data: {},
  set: () => {},
});
export const useFormData = () => useContext(FormContext);

type FieldProps = {
  name: string;
  label: string;
  hint?: string;
  wide?: boolean;
  unit?: 'currency' | '%';
  placeholder?: string;
  type?: 'text' | 'date' | 'amount';
  options?: Record<string, string>;
};

export function Field({ name, label, hint, wide, type = 'amount', unit, options, placeholder }: FieldProps) {
  const { data, set, invalid, message, core } = useFormData();
  const value = data[name] ?? '';
  const problem = invalid === name;
  // Never rewrite the input on focus. Changing its value would discard a selection during paste.
  const grouped = unit === 'currency' ? displayAmount(value) : value;
  const props = {
    id: name,
    name,
    value,
    'aria-required': core.some((f) => f.name === name) || undefined,
    'aria-invalid': problem || undefined,
    'aria-describedby':
      [unit ? name + '-unit' : '', hint ? name + '-help' : '', problem ? name + '-problem' : '']
        .filter(Boolean)
        .join(' ') || undefined,
  };
  return (
    <div className={wide ? 'field col-span-full' : 'field'}>
      <label htmlFor={name}>{label}</label>
      {problem && (
        <small id={name + '-problem'} className="field-problem">
          {message}
        </small>
      )}
      {options ? (
        <div className="relative">
          <select {...props} onChange={(e) => set(name, e.target.value)}>
            {Object.entries(options).map(([key, title]) => (
              <option key={key} value={key}>
                {title}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-3.5 pointer-events-none muted" size={16} />
        </div>
      ) : (
        <div className={unit ? 'field-input with-unit' : 'field-input'}>
          <input
            {...props}
            className={grouped !== value ? 'has-grouping' : undefined}
            type={type === 'date' ? 'date' : 'text'}
            maxLength={name === 'customPayments' ? 32000 : type === 'amount' ? 24 : 255}
            inputMode={type === 'amount' ? 'decimal' : undefined}
            placeholder={placeholder ?? (type === 'amount' ? '0' : '')}
            onChange={(e) => set(name, e.target.value)}
          />
          {grouped !== value && (
            <span className="grouped-amount" aria-hidden="true">
              {grouped}
            </span>
          )}
          {unit && (
            <span className="field-unit" id={name + '-unit'}>
              {unit === 'currency' ? data.currency.slice(0, 3) : unit}
            </span>
          )}
        </div>
      )}
      {hint && <small id={name + '-help'}>{hint}</small>}
    </div>
  );
}

export function Toggle({ name, children }: { name: string; children: React.ReactNode }) {
  const { data, set } = useFormData();
  return (
    <label className="inline-flex items-center gap-2 text-sm cursor-pointer py-1">
      <input
        type="checkbox"
        name={name}
        id={name}
        className="size-4 shrink-0"
        checked={data[name] === 'true'}
        onChange={(e) => set(name, String(e.target.checked))}
      />
      {children}
    </label>
  );
}

export function TermField({
  name,
  label,
  placeholder = 'e.g. 5',
}: {
  name: 'leaseTerm' | 'term';
  label: string;
  placeholder?: string;
}) {
  const { data, set } = useFormData();
  return (
    <div className="term-field">
      <Field name={name} label={label} placeholder={placeholder} />
      <select
        aria-label="Lease term unit"
        value={data.termUnit}
        onChange={(e) => set('termUnit', e.target.value)}
      >
        <option value="years">Years</option>
        <option value="months">Months</option>
        <option value="periods">Periods</option>
      </select>
    </div>
  );
}

export function FrequencyField() {
  return (
    <Field
      name="frequency"
      label="Payment frequency"
      options={{
        Monthly: 'Monthly',
        Quarterly: 'Quarterly',
        'Semi-annually': 'Semi-annually',
        Annually: 'Annually',
      }}
    />
  );
}

export function TimingField({ label = 'Payment timing' }: { label?: string }) {
  const { data, set } = useFormData();
  return (
    <div className="field">
      <span id="timing-label">{label}</span>
      <div className="segment" role="group" aria-labelledby="timing-label">
        {['advance', 'arrears'].map((t) => (
          <button key={t} type="button" onClick={() => set('timing', t)} aria-pressed={data.timing === t}>
            {t === 'advance' ? 'Advance' : 'Arrears'}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ChangeDate() {
  const { periods, data } = useFormData();
  const at = periods[Number(data.changePeriod) - 1];
  if (!at || at.period === 1) return null;
  return (
    <div className="lease-dates">
      <CalendarClock size={17} aria-hidden /> Change effective {formatDisplayDate(at.start)} before any rent
      due that day
    </div>
  );
}

export function MoreTerms({ mode, children }: { mode: Mode; children: React.ReactNode }) {
  const { data: d } = useFormData();
  return (
    <details className="more-terms">
      <summary>
        <SlidersHorizontal size={17} aria-hidden />
        <span>More lease options</span>
        <small>{optionsSummary(mode, d)}</small>
        <ChevronDown size={18} aria-hidden />
      </summary>
      <div className="extra-terms">
        {children}
        <details
          className="identity-fields"
          open={!!(d.entityName || d.leaseReference || d.reportingDate) || undefined}
        >
          <summary>
            <Building size={16} />
            <span>Entity &amp; reporting</span>
            <span className="hint">
              {d.entityName || d.leaseReference || d.reportingDate ? '' : 'Optional'}
            </span>
            <ChevronDown size={16} />
          </summary>
          <div className="fields">
            <Field name="entityName" label="Entity name" type="text" placeholder="Company name" />
            <Field
              name="leaseReference"
              label="Lease reference"
              type="text"
              placeholder="e.g. Lahore office 01"
            />
            <Field name="reportingDate" label="Reporting date" type="date" />
          </div>
        </details>
      </div>
    </details>
  );
}

export function RateBasis() {
  return (
    <Field
      name="rateBasis"
      label="Annual rate basis"
      options={{ nominal: 'Nominal annual', effective: 'Effective annual' }}
    />
  );
}

export function Options({
  title,
  children,
  open = false,
}: {
  title: string;
  children: React.ReactNode;
  open?: boolean;
}) {
  return (
    <details className="option-row" open={open || undefined}>
      <summary>
        {title}
        <ChevronDown size={18} />
      </summary>
      <div className="fields mt-4">{children}</div>
    </details>
  );
}

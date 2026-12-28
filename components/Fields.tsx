'use client';
import { createContext, useContext } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Draft } from '@/lib/workspace';

export const FormContext = createContext<{
  invalid?: string;
  message?: string;
  data: Draft;
  set: (name: string, value: string) => void;
}>({
  data: {},
  set: () => {},
});
export const useFormData = () => useContext(FormContext);

type FieldProps = {
  name: string;
  label: string;
  hint?: string;
  wide?: boolean;
  placeholder?: string;
  type?: 'text' | 'date' | 'amount';
  options?: Record<string, string>;
};

export function Field({ name, label, hint, wide, type = 'amount', options, placeholder }: FieldProps) {
  const { data, set, invalid, message } = useFormData();
  const value = data[name] ?? '';
  const problem = invalid === name;
  const props = {
    id: name,
    name,
    value,
    'aria-invalid': problem || undefined,
    'aria-describedby':
      [hint ? name + '-help' : '', problem ? name + '-problem' : ''].filter(Boolean).join(' ') || undefined,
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
        <input
          {...props}
          type={type === 'date' ? 'date' : 'text'}
          maxLength={name === 'customPayments' ? 32000 : type === 'amount' ? 24 : 255}
          inputMode={type === 'amount' ? 'decimal' : undefined}
          placeholder={placeholder ?? (type === 'amount' ? '0' : '')}
          onChange={(e) => set(name, e.target.value)}
        />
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
        className="size-4 accent-[#08776e] shrink-0"
        checked={data[name] === 'true'}
        onChange={(e) => set(name, String(e.target.checked))}
      />
      {children}
    </label>
  );
}

export function PaymentTerms({ lessee = false, sale = false }: { lessee?: boolean; sale?: boolean }) {
  const { data, set } = useFormData();
  const stepped = !lessee && !sale && data.useCustomSchedule === 'true';
  return (
    <>
      <Field
        name={sale ? 'transDate' : 'commencementDate'}
        label={sale ? 'Transaction date' : 'Commencement date'}
        type="date"
      />
      <Field
        name={lessee ? 'leaseTerm' : 'term'}
        label={sale ? 'Leaseback term (years)' : 'Lease term (years)'}
        placeholder="e.g. 3"
      />
      <Field
        name="frequency"
        label="Frequency"
        options={{ Monthly: 'Monthly', Quarterly: 'Quarterly', Annually: 'Annually' }}
      />
      {!stepped && (
        <Field
          name={lessee ? 'leasePayment' : sale ? 'payment' : 'paymentAmount'}
          label="Payment per period"
          placeholder="e.g. 10,000"
        />
      )}
      <div className="field">
        <span id="timing-label">Payment timing</span>
        <div className="segment" role="group" aria-labelledby="timing-label">
          {['advance', 'arrears'].map((t) => (
            <button key={t} type="button" onClick={() => set('timing', t)} aria-pressed={data.timing === t}>
              {t === 'advance' ? 'Advance' : 'Arrears'}
            </button>
          ))}
        </div>
      </div>
      {stepped && (
        <Field
          wide
          name="customPayments"
          label="Payments in order"
          type="text"
          placeholder="0, 10000, 15000"
          hint="One amount for every period, separated by commas. Enter 0 for rent-free periods."
        />
      )}
    </>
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

import { useId } from 'react';

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  limit: number;
  hint: string;
  disabled?: boolean;
  rows?: number;
};

export default function MessageField({ label, value, onChange, limit, hint, disabled, rows = 6 }: Props) {
  const id = useId();
  return (
    <div className="site-field">
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        maxLength={limit}
        rows={rows}
        disabled={disabled}
        aria-describedby={id + '-hint ' + id + '-count'}
      />
      <div className="message-hint">
        <span id={id + '-hint'}>{hint}</span>
        <span id={id + '-count'}>
          {value.length} / {limit}
        </span>
      </div>
    </div>
  );
}

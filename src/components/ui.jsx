import { useEffect } from 'react';
import { Link } from 'react-router-dom';

const cx = (...c) => c.filter(Boolean).join(' ');

const BUTTON = {
  primary: 'bg-navy text-white hover:bg-navy-700 shadow-sm',
  accent: 'bg-coral-500 text-white hover:bg-coral-600 shadow-sm',
  secondary: 'bg-white text-navy border border-stone-200 hover:bg-stone-50',
  ghost: 'text-navy hover:bg-navy-50',
  danger: 'bg-white text-red-700 border border-red-200 hover:bg-red-50',
};

export function Button({ variant = 'primary', size = 'md', className, to, ...props }) {
  const cls = cx(
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none',
    size === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-4 py-2 text-sm',
    BUTTON[variant],
    className,
  );
  if (to) return <Link to={to} className={cls} {...props} />;
  return <button type="button" className={cls} {...props} />;
}

const INPUT = 'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-stone-400 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/20';

export function Field({ label, hint, className, children }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

export const Input = ({ className, ...p }) => <input className={cx(INPUT, className)} {...p} />;
export const Textarea = ({ className, rows = 3, ...p }) => <textarea rows={rows} className={cx(INPUT, className)} {...p} />;
export function Select({ options, placeholder, className, ...p }) {
  return (
    <select className={cx(INPUT, className)} {...p}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Card({ className, children, title, action }) {
  return (
    <section className={cx('rounded-2xl border border-stone-200 bg-white shadow-sm', className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-3">
          <h2 className="font-semibold text-navy">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

const TONES = {
  navy: 'bg-navy-100 text-navy-800',
  teal: 'bg-teal-100 text-teal-800',
  coral: 'bg-coral-100 text-coral-800',
  red: 'bg-red-100 text-red-800',
  stone: 'bg-stone-100 text-stone-700',
};
export const Badge = ({ tone = 'stone', children }) => (
  <span className={cx('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', TONES[tone])}>{children}</span>
);

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display text-2xl font-semibold text-navy sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-stone-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy-900/40 p-4 sm:p-8" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className={cx('w-full rounded-2xl bg-white shadow-soft', wide ? 'max-w-3xl' : 'max-w-lg')}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
          <h2 className="display text-xl font-semibold text-navy">{title}</h2>
          <button onClick={onClose} className="rounded p-1 text-stone-400 hover:text-stone-700" aria-label="Close">
            ✕
          </button>
        </header>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export const Empty = ({ children }) => <p className="px-5 py-8 text-center text-sm text-stone-500">{children}</p>;
export const Loading = () => <p className="px-5 py-8 text-center text-sm text-stone-400">Loading…</p>;
export const ErrorNote = ({ error }) =>
  error ? <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error.message ?? String(error)}</p> : null;

export function FormActions({ onCancel, saving, submitLabel = 'Save', children }) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
      {children}
      <div className="flex-1" />
      {onCancel && (
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      )}
      <Button type="submit" disabled={saving}>
        {saving ? 'Saving…' : submitLabel}
      </Button>
    </div>
  );
}

/** Controlled-form helper: bind(name) spreads value/onChange for an input. */
export function binder(form, setForm) {
  return (name, { type } = {}) => ({
    name,
    ...(type === 'checkbox'
      ? { checked: !!form[name], onChange: (e) => setForm({ ...form, [name]: e.target.checked }) }
      : { value: form[name] ?? '', onChange: (e) => setForm({ ...form, [name]: e.target.value }) }),
  });
}

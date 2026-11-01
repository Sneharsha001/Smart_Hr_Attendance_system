import { ReactNode, useEffect, useRef, useState, ButtonHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { X, Check, AlertTriangle, Info, AlertCircle, ChevronDown, Search, Copy } from 'lucide-react';
import { classForStatus } from '@/lib/format';

// ---------------- Button ----------------
type ButtonVariant = 'primary' | 'ghost' | 'soft' | 'danger';
interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  icon?: ReactNode;
  loading?: boolean;
}
export function Button({ variant = 'soft', icon, loading, children, className = '', ...rest }: BtnProps) {
  const cls = {
    primary: 'btn-primary',
    ghost: 'btn-ghost',
    soft: 'btn-soft',
    danger: 'btn-danger',
  }[variant];
  return (
    <button className={`btn ${cls} ${className}`} {...rest}>
      {loading ? <Spinner /> : icon}
      {children}
    </button>
  );
}

// ---------------- IconButton ----------------
interface IconBtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: ButtonVariant;
}
export function IconButton({ label, variant = 'ghost', children, className = '', ...rest }: IconBtnProps) {
  const cls = {
    primary: 'btn-primary',
    ghost: 'btn-ghost',
    soft: 'btn-soft',
    danger: 'btn-danger',
  }[variant];
  return (
    <button className={`btn ${cls} btn-icon ${className}`} aria-label={label} title={label} {...rest}>
      {children}
    </button>
  );
}

// ---------------- Spinner ----------------
export function Spinner({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className="anim-spin"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}

// ---------------- Card ----------------
export function Card({ children, className = '', hover }: { children: ReactNode; className?: string; hover?: boolean }) {
  return <div className={`card ${hover ? 'card-hover' : ''} ${className}`}>{children}</div>;
}

// ---------------- Badge / Chip ----------------
export function Badge({ children, tone = 'neutral', className = '' }: { children: ReactNode; tone?: string; className?: string }) {
  return <span className={`chip tone-${tone} ${className}`}>{children}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`chip status-${classForStatus(status)}`}>{status.replace('_', ' ')}</span>;
}

// ---------------- Input ----------------
interface FieldProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}
export function Field({ label, error, hint, required, children, className = '' }: FieldProps) {
  return (
    <div className={className}>
      {label && (
        <label className="label">
          {label} {required && <span style={{ color: 'var(--danger-500)' }}>*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium" style={{ color: 'var(--danger-500)' }}>
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-faint">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextInput({ className = '', ...rest }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`input ${className}`} {...rest} />;
}

export function Select({
  className = '',
  children,
  ...rest
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select className={`input appearance-none pr-9 ${className}`} {...rest}>
        {children}
      </select>
      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-faint"
      />
    </div>
  );
}

// ---------------- Search input ----------------
export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  className = '',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
      <input
        className="input pl-9"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

// ---------------- Modal ----------------
interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}
export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md' }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="absolute inset-0 anim-fade"
        style={{ background: 'var(--scrim)', backdropFilter: 'blur(4px)' }}
        onClick={onClose}
      />
      <div
        className={`relative surface anim-scale w-full ${widths[size]} max-h-[92vh] flex flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl`}
        role="dialog"
        aria-modal="true"
        style={{ boxShadow: 'var(--shadow-lg)' }}
      >
        <header className="flex items-start justify-between gap-3 p-5 border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="min-w-0">
            <h3 className="text-h3 font-bold truncate">{title}</h3>
            {subtitle && <p className="text-sm text-muted mt-0.5">{subtitle}</p>}
          </div>
          <IconButton label="Close" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </header>
        <div className="overflow-y-auto p-5">{children}</div>
        {footer && (
          <footer
            className="flex items-center justify-end gap-2 p-4 border-t"
            style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}
          >
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body
  );
}

// ---------------- Drawer ----------------
export function Drawer({
  open,
  onClose,
  title,
  children,
  side = 'right',
  width = 460,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  side?: 'right' | 'left';
  width?: number;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex">
      <div
        className="absolute inset-0 anim-fade"
        style={{ background: 'var(--scrim)', backdropFilter: 'blur(4px)' }}
        onClick={onClose}
      />
      <aside
        className="relative surface anim-slide-right flex flex-col h-full ml-auto overflow-hidden"
        style={{ width: `min(${width}px, 100vw)`, boxShadow: 'var(--shadow-lg)' }}
        role="dialog"
        aria-modal="true"
      >
        <header className="flex items-center justify-between p-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <h3 className="text-h3 font-bold">{title}</h3>
          <IconButton label="Close" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </header>
        <div className="overflow-y-auto p-4 flex-1">{children}</div>
        {footer && (
          <footer
            className="flex items-center justify-end gap-2 p-4 border-t"
            style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}
          >
            {footer}
          </footer>
        )}
      </aside>
    </div>,
    document.body
  );
}

// ---------------- Toast host ----------------
import { useToasts } from '@/lib/toasts';
const toastIcon = {
  success: <Check size={18} />,
  error: <AlertCircle size={18} />,
  warning: <AlertTriangle size={18} />,
  info: <Info size={18} />,
};
const toastColor = {
  success: 'var(--accent-500)',
  error: 'var(--danger-500)',
  warning: 'var(--warn-500)',
  info: 'var(--info-500)',
};
export function ToastHost() {
  const { toasts, dismiss } = useToasts();
  return createPortal(
    <div className="fixed z-[60] bottom-4 right-4 left-4 sm:left-auto flex flex-col gap-2 sm:w-96 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="surface anim-rise-sm pointer-events-auto p-3.5 flex items-start gap-3"
          style={{ boxShadow: 'var(--shadow-lg)' }}
        >
          <span style={{ color: toastColor[t.kind] }} className="mt-0.5 shrink-0">
            {toastIcon[t.kind]}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{t.title}</p>
            {t.message && <p className="text-xs text-muted mt-0.5 break-words">{t.message}</p>}
          </div>
          <button onClick={() => dismiss(t.id)} className="text-faint hover:text-text" aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      ))}
    </div>,
    document.body
  );
}

// ---------------- Copy button ----------------
export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onClick = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1400);
    });
  };
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return (
    <button className="btn btn-ghost btn-icon" onClick={onClick} aria-label={label} title={label}>
      {copied ? <Check size={15} style={{ color: 'var(--accent-500)' }} /> : <Copy size={15} />}
    </button>
  );
}

// ---------------- Empty state ----------------
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 anim-fade">
      {icon && (
        <div
          className="mb-4 grid place-items-center w-14 h-14 rounded-2xl"
          style={{ background: 'var(--surface-3)', color: 'var(--text-muted)' }}
        >
          {icon}
        </div>
      )}
      <p className="text-h3 font-bold">{title}</p>
      {description && <p className="text-sm text-muted mt-1.5 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// ---------------- Error state ----------------
export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6 anim-fade">
      <div
        className="mb-3 grid place-items-center w-12 h-12 rounded-xl"
        style={{ background: 'var(--danger-50)', color: 'var(--danger-500)' }}
      >
        <AlertCircle size={22} />
      </div>
      <p className="text-sm font-semibold">{message}</p>
      {onRetry && (
        <Button variant="soft" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

// ---------------- Skeleton ----------------
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

// ---------------- Segmented control ----------------
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
}: {
  options: { label: ReactNode; value: T }[];
  value: T;
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
}) {
  return (
    <div
      className="inline-flex p-1 rounded-lg gap-1"
      style={{ background: 'var(--surface-3)', border: '1px solid var(--border)' }}
      role="tablist"
    >
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-md font-semibold transition-all ${size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'}`}
          style={
            value === o.value
              ? { background: 'var(--surface)', color: 'var(--text)', boxShadow: 'var(--shadow-sm)' }
              : { color: 'var(--text-muted)' }
          }
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---------------- Pagination ----------------
export function Pagination({
  page,
  pageSize,
  total,
  onPage,
  onPageSize,
  pageSizeOptions = [10, 20, 50, 100],
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (p: number) => void;
  onPageSize?: (s: number) => void;
  pageSizeOptions?: number[];
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3">
      <div className="flex items-center gap-3 text-xs text-muted">
        <span>
          Showing <span className="font-semibold text-text">{from}</span>–
          <span className="font-semibold text-text">{to}</span> of{' '}
          <span className="font-semibold text-text">{total.toLocaleString('en-IN')}</span>
        </span>
        {onPageSize && (
          <Select
            value={pageSize}
            onChange={(e) => onPageSize(Number(e.target.value))}
            className="!w-auto !py-1.5"
            aria-label="Page size"
          >
            {pageSizeOptions.map((o) => (
              <option key={o} value={o}>
                {o} / page
              </option>
            ))}
          </Select>
        )}
      </div>
      <div className="flex items-center gap-1">
        <IconButton label="Previous page" onClick={() => onPage(page - 1)} disabled={page <= 1}>
          <ChevronDown size={16} className="rotate-90" />
        </IconButton>
        <span className="text-xs font-semibold px-2">
          {page} / {totalPages}
        </span>
        <IconButton label="Next page" onClick={() => onPage(page + 1)} disabled={page >= totalPages}>
          <ChevronDown size={16} className="-rotate-90" />
        </IconButton>
      </div>
    </div>
  );
}

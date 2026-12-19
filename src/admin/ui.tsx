import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { Loader2, X } from 'lucide-react';

export const inputCls =
  'h-11 w-full rounded-xl border bg-white px-3.5 text-base text-ink placeholder:text-ink/35 transition-shadow focus:outline-none focus:ring-4 sm:text-[0.95rem]';
const okBorder = 'border-ink/15 focus:border-brand focus:ring-brand/15';
const badBorder = 'border-red-500 focus:border-red-500 focus:ring-red-500/15';

export function Card({ title, description, aside, children }: { title: string; description?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-ink/10 bg-white p-5 shadow-[0_10px_30px_-25px_rgb(11_18_38/0.4)] sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold tracking-tight text-ink">{title}</h3>
          {description && <p className="mt-1 max-w-prose text-sm leading-relaxed text-ink/60">{description}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  children: (props: { id: string; invalid: boolean; describedBy?: string }) => ReactNode;
}) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink/80">
        {label}
      </label>
      {children({ id, invalid: !!error, describedBy: error || hint ? noteId : undefined })}
      {error ? (
        <p id={noteId} role="alert" className="mt-1.5 text-sm font-medium text-red-600">
          {error}
        </p>
      ) : (
        hint && (
          <p id={noteId} className="mt-1.5 text-sm leading-snug text-ink/50">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function TextInput({ invalid, describedBy, className = '', ...props }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean; describedBy?: string }) {
  return (
    <input
      {...props}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={`${inputCls} ${invalid ? badBorder : okBorder} ${className}`}
    />
  );
}

/** Campo de texto já com rótulo, dica e erro. */
export function TextField({
  label,
  hint,
  error,
  value,
  onChange,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  label: string;
  hint?: ReactNode;
  error?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(f) => <TextInput {...props} id={f.id} invalid={f.invalid} describedBy={f.describedBy} value={value} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'publish';
const variants: Record<Variant, string> = {
  primary: 'bg-ink text-white hover:bg-ink/85',
  publish: 'bg-live text-white hover:brightness-110',
  secondary: 'border border-ink/15 bg-white text-ink hover:border-ink/40',
  ghost: 'text-ink/70 hover:bg-ink/5 hover:text-ink',
  danger: 'border border-red-200 bg-white text-red-600 hover:border-red-400 hover:bg-red-50',
};

export function Btn({
  variant = 'secondary',
  busy = false,
  size = 'md',
  className = '',
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; busy?: boolean; size?: 'sm' | 'md' }) {
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || busy}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
        size === 'sm' ? 'h-9 px-3 text-sm' : 'h-11 px-4 text-[0.95rem]'
      } ${variants[variant]} ${className}`}
    >
      {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

/** Botão que abre o seletor de arquivos (galeria, câmera ou computador). */
export function FileButton({
  onFiles,
  multiple = false,
  accept = 'image/*',
  busy = false,
  disabled = false,
  variant = 'primary',
  children,
}: {
  onFiles: (files: File[]) => void;
  multiple?: boolean;
  accept?: string;
  busy?: boolean;
  disabled?: boolean;
  variant?: Variant;
  children: ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          e.target.value = '';
          if (files.length) onFiles(files);
        }}
      />
      <Btn variant={variant} busy={busy} disabled={disabled} onClick={() => ref.current?.click()}>
        {children}
      </Btn>
    </>
  );
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center gap-3 text-left"
    >
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-brand' : 'bg-ink/20'}`}>
        <span className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description && <span className="block text-sm leading-snug text-ink/55">{description}</span>}
      </span>
    </button>
  );
}

export function Modal({ title, children, footer, onClose }: { title: string; children: ReactNode; footer: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-ink/60 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md rounded-2xl bg-white p-6 text-ink shadow-2xl outline-none">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="-mr-2 -mt-1 grid size-9 place-items-center rounded-full text-ink/50 hover:bg-ink/5 hover:text-ink">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-3 text-[0.95rem] leading-relaxed text-ink/70">{children}</div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>
      </div>
    </div>
  );
}

export type Notify = (kind: 'success' | 'error', message: string) => void;

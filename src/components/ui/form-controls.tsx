import { useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { LuChevronDown } from 'react-icons/lu';
import { cn } from '../../lib/cn';
import { decimalOnly, digitsOnly, groupDigits } from '../../lib/number-input';

/**
 * Field classes of the real app's Input/Textarea: edge border, brand border on focus, red border and
 * ring when invalid. (The real app's Select trigger uses the same box.)
 */
const INPUT_CLASS = cn(
  'h-9 w-full min-w-0 rounded-lg border border-edge bg-white px-3 text-sm text-ink transition-colors outline-none',
  'placeholder:text-faint focus-visible:border-brand',
  'disabled:cursor-not-allowed disabled:bg-canvas disabled:text-faint',
  'aria-invalid:border-alert aria-invalid:ring-3 aria-invalid:ring-alert/20 aria-disabled:cursor-not-allowed aria-disabled:opacity-60',
);

interface FieldLabelProps {
  htmlFor: string;
  required?: boolean;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Same markup as the real app's field label: medium ink text and a cyan asterisk for required fields. */
export function FieldLabel({ htmlFor, required, hint, className, children }: FieldLabelProps) {
  return (
    <label htmlFor={htmlFor} className={cn('block text-sm font-medium text-ink', className)}>
      {children}
      {required && (
        <span data-slot="field-required" aria-hidden className="relative -top-1 ml-0.5 text-xs text-required">
          *
        </span>
      )}
      {hint}
    </label>
  );
}

/** Error text under a field. `live`: announced as soon as it appears (for errors shown while the field keeps focus). */
export function FieldError({ id, live, children }: { id: string; live?: boolean; children: ReactNode }) {
  return (
    <p id={id} role={live ? 'alert' : undefined} className="mt-1 text-xs text-alert">
      {children}
    </p>
  );
}

export function TextInput({ className, ...props }: ComponentProps<'input'>) {
  return <input type="text" autoComplete="off" data-slot="input" className={cn(INPUT_CLASS, className)} {...props} />;
}

interface NumericInputProps extends Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type' | 'prefix'> {
  /** Digits (or a decimal) without separators. */
  value: string;
  onValueChange: (value: string) => void;
  decimal?: boolean;
  /** Short text inside the field, e.g. '입력' or '토큰'. Give the input an aria-label when it carries meaning. */
  prefix?: string;
  suffix?: string;
}

/** Number field: keeps only digits (or one decimal point) and shows thousands separators unless it is being edited. */
export function NumericInput({ value, onValueChange, decimal = false, prefix, suffix, className, onFocus, onBlur, ...props }: NumericInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  // Dropping the separators on focus rewrites the value, which collapses the selection: Tab would no longer
  // select everything, so typing would add to the old number. Restore the selection (in raw positions).
  const pendingSelection = useRef<{ start: number; end: number } | null>(null);
  useLayoutEffect(() => {
    const selection = pendingSelection.current;
    pendingSelection.current = null;
    if (editing && selection) inputRef.current?.setSelectionRange(selection.start, selection.end);
  }, [editing]);

  return (
    <div className="relative min-w-0 flex-1">
      {prefix && (
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs text-subtle">
          {prefix}
        </span>
      )}
      <input
        ref={inputRef}
        type="text"
        inputMode={decimal ? 'decimal' : 'numeric'}
        autoComplete="off"
        data-slot="input"
        value={editing ? value : groupDigits(value)}
        onFocus={(event) => {
          const shown = event.currentTarget;
          const raw = (position: number | null) => shown.value.slice(0, position ?? shown.value.length).replace(/,/g, '').length;
          pendingSelection.current = { start: raw(shown.selectionStart), end: raw(shown.selectionEnd) };
          setEditing(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setEditing(false);
          onBlur?.(event);
        }}
        onChange={(event) => onValueChange(decimal ? decimalOnly(event.target.value) : digitsOnly(event.target.value))}
        className={cn(INPUT_CLASS, 'text-right', prefix && 'pl-10', suffix && 'pr-11', className)}
        {...props}
      />
      {suffix && (
        <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-subtle">
          {suffix}
        </span>
      )}
    </div>
  );
}

/** Native <select> drawn like the real app's Select trigger. An empty value shows the placeholder option in grey. */
export function SelectInput({ className, value, children, ...props }: ComponentProps<'select'>) {
  return (
    <div className={cn('relative min-w-0', className)}>
      <select
        data-slot="select"
        value={value}
        data-placeholder={value === '' ? '' : undefined}
        className={cn(INPUT_CLASS, 'cursor-pointer appearance-none pr-9 data-placeholder:text-faint [&>option]:text-ink')}
        {...props}
      >
        {children}
      </select>
      <LuChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle" />
    </div>
  );
}

import { useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { LuChevronDown } from 'react-icons/lu';
import { cn } from '../../lib/cn';
import { restoreFocus } from '../../lib/input-modality';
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
  /** The control this label names. A group of controls (radio buttons) has no single control: give `id` instead and point the group's aria-labelledby at it. */
  htmlFor?: string;
  id?: string;
  required?: boolean;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Same markup as the real app's field label: medium ink text and a cyan asterisk for required fields. */
export function FieldLabel({ htmlFor, id, required, hint, className, children }: FieldLabelProps) {
  const content = (
    <>
      {children}
      {required && (
        <span data-slot="field-required" aria-hidden className="relative -top-1 ml-0.5 text-xs text-required">
          *
        </span>
      )}
      {hint}
    </>
  );
  const classes = cn('block text-sm font-medium text-ink', className);
  return htmlFor ? (
    <label htmlFor={htmlFor} id={id} className={classes}>
      {content}
    </label>
  ) : (
    <span id={id} className={classes}>
      {content}
    </span>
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

export interface RadioOption<T> {
  value: T;
  label: string;
}

interface RadioGroupProps<T> {
  /** Name shared by the native radios, so arrow keys move between them. Unique per form. */
  name: string;
  options: readonly RadioOption<T>[];
  /** null: nothing chosen yet (no radio is checked). */
  value: T | null;
  onValueChange: (value: T) => void;
  /** id of the FieldLabel (rendered with `id`, not `htmlFor`) that names the group. */
  labelledBy: string;
  describedBy?: string;
  invalid?: boolean;
  required?: boolean;
  /** Saving: the radios keep focus but the form ignores changes. */
  busy?: boolean;
  /** Focus left the group (moving between its radios does not count). */
  onBlur?: () => void;
  className?: string;
}

/**
 * One-row radio group drawn like the real app's RadioGroupItem: a 16px circle with an edge border that turns
 * brand-coloured with a white dot when chosen, a brand focus ring and a red border when invalid. Native radios, so
 * the arrow keys choose; in forced-colors mode the browser's own radios are shown instead.
 */
export function RadioGroup<T>({
  name,
  options,
  value,
  onValueChange,
  labelledBy,
  describedBy,
  invalid,
  required,
  busy,
  onBlur,
  className,
}: RadioGroupProps<T>) {
  // One tab stop: the chosen radio, or the first while nothing is chosen. The browser's own rule for an unchecked
  // group breaks once React re-renders the radios while one has focus (it rewrites their name), and Tab would then
  // stop on every radio.
  const chosen = options.findIndex((option) => option.value === value);
  const tabStop = chosen === -1 ? 0 : chosen;
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      aria-required={required || undefined}
      aria-disabled={busy || undefined}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onBlur?.();
      }}
      className={cn('group/radio flex h-9 items-center gap-6 aria-disabled:opacity-60', className)}
    >
      {options.map((option, index) => {
        const checked = index === chosen;
        return (
          // mousedown keeps focus where it is: leaving a field can show its message and move the radios between
          // press and release, and the click would be lost. The chosen radio takes focus once the click is done.
          <label
            key={String(option.value)}
            onMouseDown={(event) => event.preventDefault()}
            className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink group-aria-disabled/radio:cursor-not-allowed"
          >
            <span className="relative flex size-4 shrink-0">
              <input
                type="radio"
                name={name}
                value={String(index)}
                checked={checked}
                tabIndex={index === tabStop ? 0 : -1}
                onChange={(event) => {
                  onValueChange(option.value);
                  if (!busy) restoreFocus(event.currentTarget);
                }}
                className={cn(
                  'size-4 shrink-0 cursor-pointer appearance-none rounded-full border border-edge bg-white transition-colors outline-none',
                  'checked:border-brand checked:bg-brand focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/50',
                  'group-aria-invalid/radio:border-alert group-aria-invalid/radio:ring-3 group-aria-invalid/radio:ring-alert/20',
                  'group-aria-disabled/radio:cursor-not-allowed forced-colors:appearance-auto',
                )}
              />
              {checked && (
                <span aria-hidden className="pointer-events-none absolute inset-0 m-auto size-2 rounded-full bg-white forced-colors:hidden" />
              )}
            </span>
            {option.label}
          </label>
        );
      })}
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

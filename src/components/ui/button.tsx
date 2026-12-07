import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

/** Variants follow the real app's Button (shadcn + Base UI) plus the admin-console colors. */
const VARIANTS = {
  admin: 'bg-admin text-white hover:bg-admin/90',
  navy: 'bg-admin-deep text-white hover:bg-admin-deep/90',
  cancel: 'border-edge bg-white text-ink hover:bg-canvas',
  outline: 'border-line bg-white text-ink hover:bg-canvas',
  ghost: 'text-ink hover:bg-canvas',
  delete: 'bg-delete-strong text-white hover:bg-delete-strong/90',
} as const;

const SIZES = {
  sm: 'h-7 gap-1 rounded-md px-2.5 text-[13px]',
  default: 'h-8 gap-1.5 px-2.5',
  lg: 'h-9 gap-1.5 px-3',
  icon: 'size-8',
  'icon-sm': 'size-7 rounded-md',
} as const;

/** React 19: `ref` arrives as a regular prop and is spread onto the <button>. */
export interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
}

export function Button({ className, variant = 'admin', size = 'default', type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      data-slot="button"
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-transparent text-sm font-medium whitespace-nowrap transition-all outline-hidden select-none',
        'focus-visible:ring-3 focus-visible:ring-admin/30 active:not-disabled:translate-y-px',
        'disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
        '[&_svg]:pointer-events-none [&_svg]:shrink-0',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}

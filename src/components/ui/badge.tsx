import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

/**
 * Same variants and sizes as the real app's Badge (badgeVariants). Status columns in the admin
 * console use `size="cs"`: 활성 = blue, 비활성 = red.
 */
const VARIANTS = {
  blue: 'border-blue-line bg-blue/20 text-ink',
  red: 'border-red-line bg-red/20 text-ink',
  gray: 'border-gray-line bg-gray text-ink',
  teal: 'border-teal-line bg-teal-soft text-teal-ink',
  violet: 'border-violet-line bg-violet-soft text-violet-ink',
} as const;

const SIZES = {
  sm: 'h-5 rounded-md px-2',
  cs: 'h-6 rounded-md px-2',
} as const;

export type BadgeVariant = keyof typeof VARIANTS;

interface BadgeProps {
  variant: BadgeVariant;
  size?: keyof typeof SIZES;
  children: ReactNode;
  className?: string;
}

export function Badge({ variant, size = 'sm', children, className }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(
        'inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden border border-transparent text-xs font-medium whitespace-nowrap',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
    >
      {children}
    </span>
  );
}

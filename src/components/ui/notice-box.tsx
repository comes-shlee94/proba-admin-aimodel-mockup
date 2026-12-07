import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

/** Same markup as the real app's NoticeBox (items variant): 🚨 marker, keep-all line breaking. */
export function NoticeBox({ items, className }: { items: ReactNode[]; className?: string }) {
  return (
    <ul
      className={cn(
        'rounded-lg bg-canvas p-3 text-xs leading-relaxed text-subtle break-keep wrap-break-word [&_strong]:font-medium [&_strong]:text-ink',
        className,
      )}
    >
      {items.map((item, index) => (
        <li key={index} className="flex gap-0.5">
          <span aria-hidden className="flex h-[1.625em] shrink-0 items-center leading-none">
            🚨
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

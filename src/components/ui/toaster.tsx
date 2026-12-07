import { createPortal } from 'react-dom';
import { TbInfoCircle } from 'react-icons/tb';
import { cn } from '../../lib/cn';
import { useToasts, type ToastVariant } from '../../stores/toast-store';

const VARIANTS: Record<ToastVariant, string> = {
  info: 'border-gray-line bg-gray',
  warning: 'border-amber-line bg-amber-soft',
  success: 'border-blue-line bg-blue-soft',
};

/**
 * Same placement and look as the real app's GlobalToast (fixed bottom-right stack). Rendered straight
 * into <body> and exempt from modal inerting so screen readers still hear it while a dialog is open.
 * aria-atomic=false: only the newly added toast is announced, not the whole stack again.
 */
export function Toaster() {
  const toasts = useToasts();
  return createPortal(
    <div
      role="status"
      aria-live="polite"
      aria-atomic="false"
      data-inert-exempt
      className="pointer-events-none fixed right-6 bottom-6 z-[70] flex flex-col items-start gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'flex animate-toast-in items-center gap-1.5 rounded-md border py-2 pr-3.5 pl-3 text-sm text-ink shadow-lg',
            VARIANTS[t.variant],
          )}
        >
          <TbInfoCircle className="size-4 shrink-0" aria-hidden />
          <span>{t.message}</span>
        </div>
      ))}
    </div>,
    document.body,
  );
}

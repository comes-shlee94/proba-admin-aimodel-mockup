import { useEffect, useId, useRef, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/cn';
import { restoreFocus } from '../../lib/input-modality';
import { trapTab, useInertOutside } from '../../lib/modal-layer';
import { Button } from './button';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string | null;
  confirmLabel: string;
  /** 'delete' = red (DeleteDialog), 'navy' = primary action such as 저장. */
  confirmVariant?: 'delete' | 'navy';
  cancelLabel?: string;
  /** Optional middle action, e.g. 저장 안 함. */
  secondaryAction?: { label: string; onClick: () => void };
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Replica of the real app's DeleteDialog: warning icon, centered title and description, pill
 * buttons. Outside clicks do not dismiss it, Escape cancels, everything behind it is inert while it
 * is open (also when it opens over the detail drawer), and focus returns to where it was.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  confirmVariant = 'delete',
  cancelLabel = '취소',
  secondaryAction,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useInertOutside(open, layerRef);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => {
      // Next frame: the inert attributes of this layer are gone by then.
      requestAnimationFrame(() => restoreFocus(previouslyFocused));
    };
  }, [open]);

  if (!open) return null;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Portals still bubble through the React tree: keep keys from reaching the layers behind.
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      onCancel();
      return;
    }
    trapTab(event, panelRef.current);
  };

  const width = secondaryAction ? 'w-28' : 'w-36';

  return createPortal(
    <div ref={layerRef} className="fixed inset-0 z-[60]" onKeyDown={onKeyDown}>
      {/* preventDefault keeps focus in the dialog, so Escape/Tab keep working after a click here. */}
      <div className="absolute inset-0 animate-fade-in bg-black/60" aria-hidden onMouseDown={(event) => event.preventDefault()} />
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className="absolute inset-0 m-auto flex h-fit w-full max-w-[calc(100%-2rem)] animate-pop-in flex-col overflow-hidden rounded-xl bg-white px-8 pt-8 pb-6 text-center text-sm ring-1 ring-black/10 outline-none sm:max-w-md"
      >
        <img src={`${import.meta.env.BASE_URL}images/icon/common/warn.png`} alt="" className="mx-auto size-12.5 object-contain" />
        {/* wrap-anywhere: a title can hold a long model ID with no space to break at. */}
        <h2 id={titleId} className="mt-5 text-[18px] leading-snug font-semibold whitespace-pre-line wrap-anywhere text-ink">
          {title}
        </h2>
        {description && (
          <p id={descriptionId} className="mt-2 text-[15px] font-medium whitespace-pre-line text-faint">
            {description}
          </p>
        )}
        <div className="mt-6 flex justify-center gap-3">
          <Button variant="cancel" size="lg" className={cn('h-10 rounded-full', width)} onClick={onCancel} data-autofocus>
            {cancelLabel}
          </Button>
          {secondaryAction && (
            <Button
              variant="cancel"
              size="lg"
              className={cn('h-10 rounded-full border-delete text-delete hover:bg-white', width)}
              onClick={secondaryAction.onClick}
            >
              {secondaryAction.label}
            </Button>
          )}
          <Button variant={confirmVariant} size="lg" className={cn('h-10 rounded-full', width)} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

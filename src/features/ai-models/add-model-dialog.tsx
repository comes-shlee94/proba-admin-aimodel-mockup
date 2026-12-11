import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { LuLoaderCircle } from 'react-icons/lu';
import { Button } from '../../components/ui/button';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';
import { restoreFocus } from '../../lib/input-modality';
import { trapTab, useInertOutside } from '../../lib/modal-layer';
import type { AiModel, ModelFields } from '../../types/ai-model';
import { EMPTY_DRAFT, draftsEqual, fieldsFromDraft, validateDraft, visibleErrors, type DraftField } from './model-draft';
import { ModelFormFields, ReasoningFields, RequestOptionsFields } from './model-form';

interface AddModelDialogProps {
  open: boolean;
  /** Registered models, for the duplicate 모델명 check. */
  models: readonly AiModel[];
  /** Adds the model; the page closes the dialog when it resolves. */
  onAdd: (fields: ModelFields) => Promise<void>;
  onClose: () => void;
}

/** 모델 추가: a centered modal like 조직 관리 → 조직 추가. Mounted fresh on every open, so it starts empty. */
export function AddModelDialog({ open, ...props }: AddModelDialogProps) {
  return open ? <AddModelDialogContent {...props} /> : null;
}

function AddModelDialogContent({ models, onAdd, onClose }: Omit<AddModelDialogProps, 'open'>) {
  const layerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const formId = useId();
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [touched, setTouched] = useState<DraftField[]>([]);
  const [saving, setSaving] = useState(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  const errors = validateDraft(draft, models);
  const valid = Object.keys(errors).length === 0;
  const dirty = !draftsEqual(draft, EMPTY_DRAFT);
  const formProps = {
    draft,
    errors: visibleErrors(errors, touched),
    layout: 'stacked' as const,
    busy: saving,
    onChange: setDraft,
    onTouch: (...fields: DraftField[]) => setTouched((current) => [...new Set([...current, ...fields])]),
  };

  useInertOutside(true, layerRef);

  // The 모델 추가 button, read during the first render: in StrictMode the effect below runs twice,
  // and by its second run focus is already inside the dialog.
  const [returnFocusTo] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null));

  // Start on 모델명; give focus back to 모델 추가 once the dialog is gone (next frame: the page is no longer inert).
  useEffect(() => {
    panelRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => {
      requestAnimationFrame(() => restoreFocus(returnFocusTo));
    };
  }, [returnFocusTo]);

  const requestClose = () => {
    if (saving) return;
    if (dirty) setConfirmingDiscard(true);
    else onClose();
  };

  const submit = async () => {
    if (!valid || saving) return;
    setSaving(true);
    try {
      await onAdd(fieldsFromDraft(draft));
    } finally {
      setSaving(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Portals bubble through the React tree: keep keys from reaching the page behind.
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      requestClose();
      return;
    }
    trapTab(event, panelRef.current);
  };

  return createPortal(
    <div ref={layerRef} className="fixed inset-0 z-50" onKeyDown={onKeyDown}>
      {/* Like the other admin dialogs, a click outside does not close it (the form could be lost). */}
      <div className="absolute inset-0 animate-fade-in bg-black/60" aria-hidden onMouseDown={(event) => event.preventDefault()} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="absolute inset-0 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-[576px] max-w-[calc(100%-2rem)] animate-pop-in flex-col overflow-hidden rounded-xl bg-white text-sm ring-1 ring-black/10 outline-none"
      >
        <h2 id={titleId} className="sr-only">
          AI 모델 추가
        </h2>
        <form
          id={formId}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
          className="scrollbar-brand min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pt-5 pb-5"
        >
          <ModelFormFields {...formProps} />
          {draft.type === 'CHAT' && (
            <>
              <section aria-labelledby={`${formId}-reasoning`} className="border-t border-divider pt-4">
                <h3 id={`${formId}-reasoning`} className="mb-3 text-sm font-semibold text-ink">
                  추론 강도값
                </h3>
                <ReasoningFields {...formProps} />
              </section>
              <section aria-labelledby={`${formId}-request-options`} className="border-t border-divider pt-4">
                <h3 id={`${formId}-request-options`} className="mb-3 text-sm font-semibold text-ink">
                  API 요청 옵션
                </h3>
                <RequestOptionsFields {...formProps} />
              </section>
            </>
          )}
        </form>
        {/* mousedown keeps focus where it is: leaving a field can show its message and, the panel being
            centered, move these buttons between press and release. */}
        <div className="flex shrink-0 justify-end gap-2 border-t border-divider px-4 py-3" onMouseDown={(event) => event.preventDefault()}>
          <Button
            variant="cancel"
            size="lg"
            className="min-w-23 rounded-full px-6"
            aria-disabled={saving || undefined}
            onClick={saving ? undefined : requestClose}
          >
            취소
          </Button>
          {/* Disabled until every required field is filled, like 조직 추가. min-w-28 fits '추가 중' with its spinner. */}
          <Button
            type="submit"
            form={formId}
            variant="navy"
            size="lg"
            className="min-w-28 rounded-full px-6"
            disabled={!valid}
            aria-disabled={saving || undefined}
          >
            {saving ? (
              <>
                <LuLoaderCircle className="size-4 animate-spin" aria-hidden />
                추가 중
              </>
            ) : (
              '추가'
            )}
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmingDiscard}
        title="모델 추가를 취소할까요?"
        description="입력한 내용은 저장되지 않습니다."
        confirmLabel="닫기"
        cancelLabel="계속 입력"
        onConfirm={() => {
          setConfirmingDiscard(false);
          onClose();
        }}
        onCancel={() => setConfirmingDiscard(false)}
      />
    </div>,
    document.body,
  );
}

import { useEffect, useRef, useState } from 'react';
import { FaBrain } from 'react-icons/fa';
import { AdminLayout } from '../../components/layout/admin-layout';
import { Button } from '../../components/ui/button';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';
import { restoreFocus } from '../../lib/input-modality';
import { withJosa } from '../../lib/josa';
import { toast } from '../../stores/toast-store';
import type { AiModel, ModelFields } from '../../types/ai-model';
import { AddModelDialog } from './add-model-dialog';
import { AiModelDrawer } from './ai-model-drawer';
import { AiModelTable } from './ai-model-table';
import { MOCK_MODELS } from './mock-models';
import {
  draftFromModel,
  draftsEqual,
  fieldsFromDraft,
  validateDraft,
  visibleErrors,
  type DraftField,
  type ModelDraft,
} from './model-draft';
import { useAiModels } from './use-ai-models';

interface DrawerState {
  modelId: string;
  /** Playing the close animation. */
  closing: boolean;
}

interface EditState {
  modelId: string;
  draft: ModelDraft;
  /** Fields the admin has been through; their errors are shown. */
  touched: DraftField[];
  /** Show every error (after trying to close with an invalid draft). */
  showAllErrors: boolean;
}

export function AiModelsPage() {
  const { models, setActive, updateModel, addModel } = useAiModels(MOCK_MODELS);
  const [drawer, setDrawer] = useState<DrawerState | null>(null);
  const [edit, setEdit] = useState<EditState | null>(null);
  /** Model being saved (the mock request takes ~600 ms). */
  const [savingId, setSavingId] = useState<string | null>(null);
  /**
   * Asking before closing the drawer with changes: '변경사항을 저장할까요?', or only '저장하지 않고 닫을까요?'
   * when the draft cannot be saved. Which one is decided when rendering, from the current draft.
   */
  const [confirmingClose, setConfirmingClose] = useState(false);
  const [pendingDeactivate, setPendingDeactivate] = useState<AiModel | null>(null);
  const [adding, setAdding] = useState(false);

  const selectedId = drawer?.modelId ?? null;
  const selected = models.find((m) => m.id === selectedId) ?? null;
  const editing = edit !== null && edit.modelId === selectedId;
  const saving = savingId !== null && savingId === selectedId;
  const errors = editing ? validateDraft(edit.draft, models, edit.modelId) : {};
  const valid = Object.keys(errors).length === 0;
  const dirty = editing && selected !== null && !draftsEqual(edit.draft, draftFromModel(selected));

  const openDetail = (modelId: string) => {
    if (drawer) return;
    setEdit(null);
    setDrawer({ modelId, closing: false });
  };

  /** Starts the close animation; onDrawerExited finishes it. */
  const closeDrawer = () => {
    setEdit(null);
    setDrawer((current) => (current && !current.closing ? { ...current, closing: true } : current));
  };

  /** Element to focus once the drawer is gone (selector of the model name button in its row). */
  const returnFocusTo = useRef<string | null>(null);

  const onDrawerExited = () => {
    if (!drawer) return;
    returnFocusTo.current = `[data-model-trigger="${drawer.modelId}"]`;
    setDrawer(null);
  };

  // Runs after the drawer unmounted (and its inert cleanup ran), so the target can take focus.
  // No focus ring when the drawer was closed with the mouse.
  useEffect(() => {
    if (drawer || !returnFocusTo.current) return;
    restoreFocus(document.querySelector<HTMLElement>(returnFocusTo.current));
    returnFocusTo.current = null;
  }, [drawer]);

  // Close button, Escape and a click outside the drawer all land here.
  const requestClose = () => {
    if (!drawer || drawer.closing || saving) return; // a save in progress finishes first
    if (!dirty) {
      closeDrawer();
      return;
    }
    // An invalid draft cannot be saved: show every error, behind the prompt that only offers 저장 안 함.
    if (!valid) setEdit((current) => (current ? { ...current, showAllErrors: true } : current));
    setConfirmingClose(true);
  };

  const save = async ({ closeAfter = false } = {}) => {
    if (!selected || !edit || !dirty || !valid || savingId !== null) return;
    const { modelId, draft } = edit;
    const fields = fieldsFromDraft(draft);
    setSavingId(modelId);
    try {
      await updateModel(modelId, fields);
      toast(`${fields.name}의 변경사항을 저장했습니다.`, 'success');
      // The drawer cannot be closed while saving, so it still shows this model.
      if (closeAfter) closeDrawer();
      else setEdit(null);
    } finally {
      setSavingId(null);
    }
  };

  const startEdit = () => {
    if (!selected) return;
    setEdit({ modelId: selected.id, draft: draftFromModel(selected), touched: [], showAllErrors: false });
  };

  const add = async (fields: ModelFields) => {
    await addModel(fields);
    toast(`${withJosa(fields.name, '을/를')} 추가했습니다.`, 'success');
    setAdding(false);
  };

  // 관리 → 활성화 / 비활성화 (same flow as the current page; no minimum-active rule yet).
  const toggleActive = (model: AiModel) => {
    if (model.active) {
      setPendingDeactivate(model);
      return;
    }
    setActive(model.id, true);
    toast(`${withJosa(model.name, '을/를')} 활성화했습니다.`, 'success');
  };

  const confirmDeactivate = () => {
    if (!pendingDeactivate) return;
    setActive(pendingDeactivate.id, false);
    toast(`${withJosa(pendingDeactivate.name, '을/를')} 비활성화했습니다.`, 'warning');
    setPendingDeactivate(null);
  };

  const discardAndClose = () => {
    setConfirmingClose(false);
    closeDrawer();
  };

  return (
    <AdminLayout title="AI 모델" description="평가에 사용할 AI 모델 조회 및 모델별 추론 강도값 관리" icon={FaBrain}>
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-ink">전체 {models.length}</p>
          <Button variant="navy" size="lg" className="rounded-full px-5" onClick={() => setAdding(true)}>
            모델 추가
          </Button>
        </div>
        <AiModelTable models={models} selectedId={selectedId} onOpenDetail={openDetail} onToggleActive={toggleActive} />
      </div>

      {drawer && selected && (
        <AiModelDrawer
          model={selected}
          closing={drawer.closing}
          editing={editing}
          draft={editing ? edit.draft : null}
          errors={editing ? visibleErrors(errors, edit.touched, edit.showAllErrors) : {}}
          showAllErrors={editing && edit.showAllErrors}
          canSave={dirty && valid}
          saving={saving}
          onStartEdit={startEdit}
          onDraftChange={(draft) => setEdit((current) => (current ? { ...current, draft } : current))}
          onTouch={(...fields) =>
            setEdit((current) => (current ? { ...current, touched: [...new Set([...current.touched, ...fields])] } : current))
          }
          onCancelEdit={() => setEdit(null)}
          onSave={() => void save()}
          onClose={requestClose}
          onExited={onDrawerExited}
        />
      )}

      <AddModelDialog open={adding} models={models} onAdd={add} onClose={() => setAdding(false)} />

      <ConfirmDialog
        open={confirmingClose && valid}
        title="변경사항을 저장할까요?"
        description="저장하지 않으면 수정한 내용이 반영되지 않습니다."
        confirmLabel="저장"
        confirmVariant="navy"
        secondaryAction={{ label: '저장 안 함', onClick: discardAndClose }}
        onConfirm={() => {
          setConfirmingClose(false);
          void save({ closeAfter: true });
        }}
        onCancel={() => setConfirmingClose(false)}
      />
      <ConfirmDialog
        open={confirmingClose && !valid}
        title="저장하지 않고 닫을까요?"
        description="입력값에 오류가 있어 지금은 저장할 수 없습니다."
        confirmLabel="저장 안 함"
        onConfirm={discardAndClose}
        onCancel={() => setConfirmingClose(false)}
      />
      <ConfirmDialog
        open={pendingDeactivate !== null}
        title={pendingDeactivate ? `${withJosa(pendingDeactivate.name, '을/를')} 비활성화할까요?` : ''}
        description="해당 모델을 사용하는 모든 스케줄이 정지됩니다."
        confirmLabel="비활성화"
        onConfirm={confirmDeactivate}
        onCancel={() => setPendingDeactivate(null)}
      />
    </AdminLayout>
  );
}

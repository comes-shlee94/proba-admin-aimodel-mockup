import { useEffect, useRef, useState } from 'react';
import { FaBrain } from 'react-icons/fa';
import { AdminLayout } from '../../components/layout/admin-layout';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';
import { restoreFocus } from '../../lib/input-modality';
import { withJosa } from '../../lib/josa';
import { toast } from '../../stores/toast-store';
import type { AiModel } from '../../types/ai-model';
import { AiModelDrawer } from './ai-model-drawer';
import { AiModelTable } from './ai-model-table';
import { MOCK_MODELS } from './mock-models';
import { useAiModels } from './use-ai-models';

interface DrawerState {
  modelId: string;
  /** Where it was opened from, to return focus there when it closes. */
  openedFrom: 'row' | 'menu';
  /** Playing the close animation. */
  closing: boolean;
}

interface EditState {
  modelId: string;
  draft: string;
}

export function AiModelsPage() {
  const { models, setActive, saveReasoning } = useAiModels(MOCK_MODELS);
  const [drawer, setDrawer] = useState<DrawerState | null>(null);
  const [edit, setEdit] = useState<EditState | null>(null);
  /** Model whose reasoning setting is being saved (the mock request takes ~600 ms). */
  const [savingId, setSavingId] = useState<string | null>(null);
  /** Asking "변경사항을 저장할까요?" before closing the drawer. */
  const [confirmingClose, setConfirmingClose] = useState(false);
  const [pendingDeactivate, setPendingDeactivate] = useState<AiModel | null>(null);

  const selectedId = drawer?.modelId ?? null;
  const selected = models.find((m) => m.id === selectedId) ?? null;
  const editing = edit !== null && edit.modelId === selectedId;
  const saving = savingId !== null && savingId === selectedId;
  const dirty = editing && selected?.reasoning != null && edit.draft !== selected.reasoning.value;

  const openDetail = (modelId: string, openedFrom: 'row' | 'menu') => {
    if (drawer) return;
    setEdit(null);
    setDrawer({ modelId, openedFrom, closing: false });
  };

  /** Starts the close animation; onDrawerExited finishes it. */
  const closeDrawer = () => {
    setEdit(null);
    setDrawer((current) => (current && !current.closing ? { ...current, closing: true } : current));
  };

  /** Element to focus once the drawer is gone (selector of the row name or the gear it came from). */
  const returnFocusTo = useRef<string | null>(null);

  const onDrawerExited = () => {
    if (!drawer) return;
    const attribute = drawer.openedFrom === 'menu' ? 'data-model-manage' : 'data-model-trigger';
    returnFocusTo.current = `[${attribute}="${drawer.modelId}"]`;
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
    if (dirty) setConfirmingClose(true);
    else closeDrawer();
  };

  const save = async ({ closeAfter = false } = {}) => {
    if (!selected || !edit || !dirty || savingId !== null) return;
    const { modelId, draft } = edit;
    const { name } = selected;
    setSavingId(modelId);
    try {
      await saveReasoning(modelId, draft);
      toast(`${name}의 추론 설정값을 저장했습니다.`, 'success');
      // The drawer cannot be closed while saving, so it still shows this model.
      if (closeAfter) closeDrawer();
      else setEdit(null);
    } finally {
      setSavingId(null);
    }
  };

  const startEdit = () => {
    if (!selected?.reasoning) return;
    setEdit({ modelId: selected.id, draft: selected.reasoning.value });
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

  return (
    <AdminLayout title="AI 모델" description="평가에 사용할 AI 모델 조회 및 모델별 추론 설정값 관리" icon={FaBrain}>
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <p className="text-sm text-ink">전체 {models.length}</p>
        <AiModelTable models={models} selectedId={selectedId} onOpenDetail={openDetail} onToggleActive={toggleActive} />
      </div>

      {drawer && selected && (
        <AiModelDrawer
          model={selected}
          closing={drawer.closing}
          editing={editing}
          draft={editing ? edit.draft : null}
          dirty={dirty}
          saving={saving}
          onStartEdit={startEdit}
          onDraftChange={(draft) => setEdit((current) => (current ? { ...current, draft } : current))}
          onCancelEdit={() => setEdit(null)}
          onSave={() => void save()}
          onClose={requestClose}
          onExited={onDrawerExited}
        />
      )}

      <ConfirmDialog
        open={confirmingClose}
        title="변경사항을 저장할까요?"
        description="저장하지 않으면 수정한 추론 설정값이 반영되지 않습니다."
        confirmLabel="저장"
        confirmVariant="navy"
        secondaryAction={{
          label: '저장 안 함',
          onClick: () => {
            setConfirmingClose(false);
            closeDrawer();
          },
        }}
        onConfirm={() => {
          setConfirmingClose(false);
          void save({ closeAfter: true });
        }}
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

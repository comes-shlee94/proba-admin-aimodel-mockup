import { useCallback, useState } from 'react';
import { formatDateTime } from '../../lib/format';
import type { AiModel, ModelFields } from '../../types/ai-model';

const MOCK_LATENCY_MS = 600;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Mock data layer for the AI model page. Swap the bodies for React Query calls
 * (e.g. GET /api/admin/models, POST /api/admin/models, PATCH /api/admin/models/:id) when the backend exists.
 * No rule limits deactivation yet (e.g. "keep at least one active model"): it is undecided.
 */
export function useAiModels(initial: AiModel[]) {
  const [models, setModels] = useState(initial);

  const setActive = useCallback((id: string, active: boolean) => {
    setModels((list) => list.map((m) => (m.id === id ? { ...m, active } : m)));
  }, []);

  /** 수정: 기본 정보, 추론 강도값 and API 요청 옵션 (활성화 and 등록일 stay as they are). */
  const updateModel = useCallback(async (id: string, fields: ModelFields) => {
    await wait(MOCK_LATENCY_MS);
    setModels((list) => list.map((m) => (m.id === id ? { ...m, ...fields } : m)));
  }, []);

  /** 모델 추가: new models start active and go to the top of the list (newest first). */
  const addModel = useCallback(async (fields: ModelFields) => {
    await wait(MOCK_LATENCY_MS);
    const registeredAt = formatDateTime(new Date());
    setModels((list) => {
      const next = Math.max(0, ...list.map((m) => Number(m.id.replace(/\D/g, '')) || 0)) + 1;
      return [{ ...fields, id: `m-${String(next).padStart(2, '0')}`, active: true, registeredAt }, ...list];
    });
  }, []);

  return { models, setActive, updateModel, addModel };
}

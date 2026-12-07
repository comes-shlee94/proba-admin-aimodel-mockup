import { useCallback, useState } from 'react';
import type { AiModel } from '../../types/ai-model';

const MOCK_LATENCY_MS = 600;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Mock data layer for the AI model page. Swap the bodies for React Query calls
 * (e.g. GET /api/admin/models, PATCH /api/admin/models/:id) when the backend exists.
 * No rule limits deactivation yet (e.g. "keep at least one active model"): it is undecided.
 */
export function useAiModels(initial: AiModel[]) {
  const [models, setModels] = useState(initial);

  const setActive = useCallback((id: string, active: boolean) => {
    setModels((list) => list.map((m) => (m.id === id ? { ...m, active } : m)));
  }, []);

  const saveReasoning = useCallback(async (id: string, value: string) => {
    await wait(MOCK_LATENCY_MS);
    setModels((list) =>
      list.map((m) => (m.id === id && m.reasoning ? { ...m, reasoning: { ...m.reasoning, value } } : m)),
    );
  }, []);

  return { models, setActive, saveReasoning };
}

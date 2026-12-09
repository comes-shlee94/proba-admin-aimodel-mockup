import type { ModelType } from '../../types/ai-model';

export const MODEL_TYPES: readonly ModelType[] = ['CHAT', 'EMBEDDING'];

export const MODEL_TYPE_LABEL: Record<ModelType, string> = {
  CHAT: 'Chat',
  EMBEDDING: 'Embedding',
};

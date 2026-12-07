/** 일반 모델(채팅·추론) / 임베딩 모델 */
export type ModelType = 'GENERAL' | 'EMBEDDING';

export type ProviderKey = 'openai' | 'anthropic' | 'google' | 'upstage' | 'naver';

/** 모델 공급자. 추론 강도 설정은 공급자마다 부르는 이름이 다르다. */
export interface Provider {
  key: ProviderKey;
  name: string;
  /** Reasoning-strength parameter as the provider documents it, e.g. "Reasoning Effort". */
  reasoningLabel: string;
  /** Provider-specific meaning of a value, when it differs from the generic description. */
  levelDescriptions?: Partial<Record<string, string>>;
}

/** 추론 설정값: the reasoning-strength level configured for a model. */
export interface ReasoningSetting {
  /** Allowed values for this specific model, ordered from weakest to strongest. */
  options: string[];
  /** Value the provider API applies when the parameter is omitted. */
  defaultValue: string;
  /** Value PROBA sends for this model. */
  value: string;
}

export interface ModelPrice {
  currency: 'USD' | 'KRW';
  /** Price per 1M input tokens. */
  input: number;
  /** Price per 1M output tokens; null for embedding models. */
  output: number | null;
}

export interface AiModel {
  id: string;
  /** 모델명 */
  name: string;
  /** 모델 공급자 */
  provider: ProviderKey;
  /** Model id sent to the provider API (not shown on this screen). */
  modelId: string;
  /** 모델 타입 */
  type: ModelType;
  /** 활성화 (활성/비활성) */
  active: boolean;
  /**
   * 추론 설정값. null when the model has no reasoning-strength parameter
   * (every embedding model, and general models without reasoning).
   */
  reasoning: ReasoningSetting | null;
  /** Context 길이: context window in tokens (for embedding models, the maximum input). */
  contextWindow: number;
  /** 최대 출력 토큰; null for embedding models, which return vectors instead of text. */
  maxOutputTokens: number | null;
  /** 단가 */
  price: ModelPrice;
  /** 등록일 'YYYY-MM-DD HH:mm' */
  registeredAt: string;
}

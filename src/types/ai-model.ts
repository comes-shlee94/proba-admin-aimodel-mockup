/** Chat(대화·추론) / Embedding */
export type ModelType = 'CHAT' | 'EMBEDDING';

/** 공급사, chosen from a fixed list (PROVIDERS). */
export type Provider = 'OpenAI' | 'Anthropic' | 'Google';

/** 추론 강도값: the reasoning-strength level configured for a model. */
export interface ReasoningSetting {
  /** 선택 가능 값: the values the admin entered for this model, in the order they were added. */
  options: string[];
  /** 공급사 기본값: value the provider API applies when the parameter is omitted. */
  defaultValue: string;
  /** 추론 강도값: value PROBA sends for this model. */
  value: string;
}

/** thinking (Anthropic): how the request asks the model to think. */
export type ThinkingMode = 'adaptive' | 'disabled';

/**
 * API 요청 옵션: switches for what PROBA sends with a request. Chat models only, and each option applies to certain
 * 공급사 (see request-options.ts); options that do not apply keep their defaults.
 */
export interface RequestOptions {
  /** thinking (Anthropic); null = the parameter is not sent. */
  thinking: ThinkingMode | null;
  /** output_token_factor (Anthropic): multiplies the output cap (Korean text and thinking tokens), 0.01–99.99. */
  outputTokenFactor: number;
  /** strip_schema_lengths (OpenAI): send JSON schemas without minLength / maxLength. */
  stripSchemaLengths: boolean;
  /** explicit_cache_mode (OpenAI) */
  explicitCacheMode: boolean;
  /** send_prompt_cache_key (OpenAI) */
  sendPromptCacheKey: boolean;
  /** send_service_tier (OpenAI, Google) */
  sendServiceTier: boolean;
}

/** 단가 in USD, the only currency. */
export interface ModelPrice {
  /** USD per 1M input tokens. */
  input: number;
  /** USD per 1M output tokens; null for Embedding models. */
  output: number | null;
}

export interface AiModel {
  id: string;
  /** 모델명: the model ID sent to the provider API (e.g. 'gpt-6.2-sol'). */
  name: string;
  /** 공급사 */
  provider: Provider;
  /** 모델 타입 */
  type: ModelType;
  /** 활성화 (활성/비활성); changed only from the 관리 menu. */
  active: boolean;
  /**
   * 추론 강도값 설정. null when the model has no reasoning-strength parameter
   * (every Embedding model, and Chat models without reasoning).
   */
  reasoning: ReasoningSetting | null;
  /** Context 길이: context window in tokens (for Embedding models, the maximum input). */
  contextWindow: number;
  /** 최대 출력 토큰; null for Embedding models, which return vectors instead of text. */
  maxOutputTokens: number | null;
  /** 이미지 입력: whether the model accepts images in its input (every 모델 타입). */
  imageInput: boolean;
  /** 임베딩 최대 차원: size of the largest vector the model returns (Embedding only); null for Chat models. */
  embeddingDimensions: number | null;
  /** 단가 */
  price: ModelPrice;
  /** API 요청 옵션 */
  requestOptions: RequestOptions;
  /** 등록일 'YYYY-MM-DD HH:mm' */
  registeredAt: string;
}

/** What an admin enters when adding or editing a model: everything except the id, 활성화 and 등록일. */
export type ModelFields = Omit<AiModel, 'id' | 'active' | 'registeredAt'>;

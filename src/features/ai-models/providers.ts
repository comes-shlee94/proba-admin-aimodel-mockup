import type { ModelType, Provider, ProviderKey } from '../../types/ai-model';

/**
 * 모델 공급자별 추론 강도 파라미터 이름 (2026-12-04 기준 공급자 문서 표기).
 * 요청 필드: OpenAI `reasoning.effort` · Anthropic `output_config.effort` ·
 * Google `generationConfig.thinkingConfig.thinkingLevel` · Upstage `reasoning_effort` ·
 * NAVER Cloud `thinking.effort`. 허용 값과 기본값은 모델마다 달라 mock-models.ts 에 둔다.
 */
export const PROVIDERS: Record<ProviderKey, Provider> = {
  openai: { key: 'openai', name: 'OpenAI', reasoningLabel: 'Reasoning Effort' },
  anthropic: { key: 'anthropic', name: 'Anthropic', reasoningLabel: 'Effort' },
  google: { key: 'google', name: 'Google', reasoningLabel: 'Thinking Level' },
  upstage: {
    key: 'upstage',
    name: 'Upstage',
    reasoningLabel: 'Reasoning Effort',
    levelDescriptions: {
      none: '추론하지 않습니다. 값을 보내지 않을 때와 같습니다.',
      minimal: '추론하지 않습니다. none과 같습니다.',
    },
  },
  naver: {
    key: 'naver',
    name: 'NAVER Cloud',
    reasoningLabel: 'Thinking Effort',
    levelDescriptions: {
      none: '추론하지 않습니다.',
      low: '짧게 추론합니다.',
      medium: '중간 길이로 추론합니다.',
      high: '길게 추론합니다.',
    },
  },
};

export const MODEL_TYPE_LABEL: Record<ModelType, string> = {
  GENERAL: '일반 모델',
  EMBEDDING: '임베딩 모델',
};

/** What each reasoning-strength value means, shown when an admin reads or picks one. */
const LEVEL_DESCRIPTION: Record<string, string> = {
  none: '추론 없이 바로 응답합니다. 가장 빠르고 비용이 낮습니다.',
  minimal: '최소한으로만 추론합니다. 단순 분류·추출에 적합합니다.',
  low: '가볍게 추론합니다. 응답이 빠르고 토큰 사용량이 적습니다.',
  medium: '속도·비용과 답변 품질의 균형을 맞춥니다.',
  high: '깊게 추론합니다. 응답 시간과 토큰 사용량이 늘어납니다.',
  xhigh: '매우 깊게 추론합니다. 복잡한 평가·코딩 작업에 적합합니다.',
  max: '가능한 최대로 추론합니다. 정확도가 최우선일 때 사용합니다.',
};

export function describeLevel(provider: ProviderKey, value: string): string {
  return PROVIDERS[provider].levelDescriptions?.[value] ?? LEVEL_DESCRIPTION[value] ?? '공급자 문서의 설명을 따릅니다.';
}

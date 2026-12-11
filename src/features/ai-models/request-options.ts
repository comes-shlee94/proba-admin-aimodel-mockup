import type { ModelType, Provider, RequestOptions, ThinkingMode } from '../../types/ai-model';

export type RequestOptionKey = keyof RequestOptions;
export type SwitchOptionKey = 'stripSchemaLengths' | 'explicitCacheMode' | 'sendPromptCacheKey' | 'sendServiceTier';

/** What every model starts with, and what is saved for an option that does not apply (the table's defaults). */
export const DEFAULT_REQUEST_OPTIONS: RequestOptions = {
  thinking: null,
  outputTokenFactor: 1,
  stripSchemaLengths: false,
  explicitCacheMode: false,
  sendPromptCacheKey: false,
  sendServiceTier: false,
};

/** The 공급사 each option is shown for (Chat models only). */
const OPTION_PROVIDERS: Record<RequestOptionKey, readonly Provider[]> = {
  thinking: ['Anthropic'],
  outputTokenFactor: ['Anthropic'],
  stripSchemaLengths: ['OpenAI'],
  explicitCacheMode: ['OpenAI'],
  sendPromptCacheKey: ['OpenAI'],
  sendServiceTier: ['OpenAI', 'Google'],
};

/** Whether an option is shown (and saved) for this 모델 타입 and 공급사. */
export function optionApplies(key: RequestOptionKey, type: ModelType, provider: Provider | ''): boolean {
  return type === 'CHAT' && provider !== '' && OPTION_PROVIDERS[key].includes(provider);
}

/** The select's choices. '보내지 않음' is a real choice (not a placeholder), so it has its own value instead of ''. */
export const THINKING_CHOICES: readonly { value: ThinkingMode | 'none'; label: string }[] = [
  { value: 'none', label: '보내지 않음' },
  { value: 'adaptive', label: 'adaptive' },
  { value: 'disabled', label: 'disabled' },
];

export const THINKING_LABEL = 'Thinking 방식';
export const THINKING_DESCRIPTION = '보내지 않으면 모델의 기본 동작을 따릅니다.';
export const FACTOR_LABEL = '출력 토큰 배수';
export const FACTOR_DESCRIPTION = '출력 상한에 곱하는 수 (한국어·사고 토큰 보정)';

/** The on/off options, in the order they are listed. */
export const SWITCH_OPTIONS: readonly { key: SwitchOptionKey; label: string; description: string }[] = [
  { key: 'stripSchemaLengths', label: '스키마 길이 제한 빼기', description: 'JSON 스키마의 minLength·maxLength를 빼고 보냅니다.' },
  { key: 'explicitCacheMode', label: 'explicit 캐시 모드', description: 'explicit 캐시 모드로 요청합니다.' },
  { key: 'sendPromptCacheKey', label: 'prompt_cache_key 보내기', description: '요청에 prompt_cache_key를 함께 보냅니다.' },
  { key: 'sendServiceTier', label: 'service_tier 보내기', description: '요청에 service_tier를 함께 보냅니다.' },
];

/** 1.2 → '1.20' (the factor always shows two decimals). */
export const factorText = (factor: number) => factor.toFixed(2);

/** How the drawer view shows each kind of value. */
export const thinkingText = (thinking: ThinkingMode | null) => thinking ?? '보내지 않음';
export const switchText = (on: boolean) => (on ? '켜짐' : '꺼짐');

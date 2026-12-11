import type { AiModel, ModelFields, ModelType, Provider, RequestOptions, ThinkingMode } from '../../types/ai-model';
import { DEFAULT_REQUEST_OPTIONS, factorText, optionApplies, type RequestOptionKey } from './request-options';

/**
 * Form state shared by 모델 추가 and the drawer's 수정. Numbers stay strings while they are typed;
 * fieldsFromDraft() turns a valid draft into model fields.
 */
export interface ModelDraft {
  /** 모델명: the model ID sent to the provider API. */
  name: string;
  /** 공급사; '' until chosen. */
  provider: Provider | '';
  type: ModelType;
  contextWindow: string;
  /** Chat only. */
  maxOutputTokens: string;
  /** 이미지 입력 (every 모델 타입): 포함 = true, 미포함 = false; null until chosen. */
  imageInput: boolean | null;
  /** 임베딩 최대 차원 (Embedding only). */
  embeddingDimensions: string;
  /** USD, like every price. */
  priceInput: string;
  /** Chat only. */
  priceOutput: string;
  /** 선택 가능 값 (Chat only), written by the admin, in the order added. None = no reasoning-strength parameter. */
  reasoningOptions: string[];
  /**
   * Text in the 선택 가능 값 field that has not been added yet. It counts as a change (closing asks first) and
   * blocks saving until it is added or cleared, so nothing typed is lost or dropped silently.
   */
  optionInput: string;
  /** 공급사 기본값; '' until chosen. */
  reasoningDefault: string;
  /** 추론 강도값; '' until chosen. */
  reasoningValue: string;
  /** API 요청 옵션 (each only where optionApplies). thinking: '' = not sent. */
  thinking: ThinkingMode | '';
  /** 출력 토큰 배수, typed (up to 2 decimals). */
  outputTokenFactor: string;
  stripSchemaLengths: boolean;
  explicitCacheMode: boolean;
  sendPromptCacheKey: boolean;
  sendServiceTier: boolean;
}

export type DraftField = keyof ModelDraft;
export type DraftErrors = Partial<Record<DraftField, string>>;

export const EMPTY_DRAFT: ModelDraft = {
  name: '',
  provider: '',
  type: 'CHAT',
  contextWindow: '',
  maxOutputTokens: '',
  imageInput: null,
  embeddingDimensions: '',
  priceInput: '',
  priceOutput: '',
  reasoningOptions: [],
  optionInput: '',
  reasoningDefault: '',
  reasoningValue: '',
  ...draftOptions(DEFAULT_REQUEST_OPTIONS),
};

function draftOptions(options: RequestOptions) {
  return {
    thinking: options.thinking ?? '',
    outputTokenFactor: factorText(options.outputTokenFactor),
    stripSchemaLengths: options.stripSchemaLengths,
    explicitCacheMode: options.explicitCacheMode,
    sendPromptCacheKey: options.sendPromptCacheKey,
    sendServiceTier: options.sendServiceTier,
  } satisfies Partial<ModelDraft>;
}

export function draftFromModel(model: AiModel): ModelDraft {
  return {
    name: model.name,
    provider: model.provider,
    type: model.type,
    contextWindow: String(model.contextWindow),
    maxOutputTokens: model.maxOutputTokens === null ? '' : String(model.maxOutputTokens),
    imageInput: model.imageInput,
    embeddingDimensions: model.embeddingDimensions === null ? '' : String(model.embeddingDimensions),
    priceInput: String(model.price.input),
    priceOutput: model.price.output === null ? '' : String(model.price.output),
    reasoningOptions: model.reasoning?.options ?? [],
    optionInput: '',
    reasoningDefault: model.reasoning?.defaultValue ?? '',
    reasoningValue: model.reasoning?.value ?? '',
    ...draftOptions(model.requestOptions),
  };
}

const REQUIRED = '필수 입력 항목입니다.';
const CHOOSE = '선택해주세요.';
const PENDING_OPTION = '추가하지 않은 값이 있습니다. Enter나 값 추가로 추가하거나 지워주세요.';

/**
 * 모델명 is the model ID sent to the provider API: no spaces, and unique within its 공급사, like the table's unique
 * key (provider, model_name): the same name (case counts) may exist under another 공급사. Fields that only one
 * 모델 타입 has are checked for that type only (Chat: 최대 출력 토큰, 출력 단가, 추론 강도값; Embedding: 임베딩 최대
 * 차원); 이미지 입력 is required for both; API 요청 옵션 only where they apply. `selfId` is the model being edited, so
 * it does not collide with itself.
 */
export function validateDraft(draft: ModelDraft, models: readonly AiModel[], selfId?: string): DraftErrors {
  const errors: DraftErrors = {};
  const chat = draft.type === 'CHAT';
  const others = models.filter((model) => model.id !== selfId);

  const name = draft.name.trim();
  if (!name) errors.name = REQUIRED;
  else if (/\s/.test(name)) errors.name = '공백 없이 입력해주세요.';
  else if (draft.provider && others.some((model) => model.provider === draft.provider && model.name === name)) {
    errors.name = '같은 공급사에 이미 등록된 모델명입니다.';
  }

  if (!draft.provider) errors.provider = CHOOSE;

  const checkCount = (field: 'contextWindow' | 'maxOutputTokens' | 'embeddingDimensions') => {
    if (!draft[field]) errors[field] = REQUIRED;
    else if (Number(draft[field]) < 1) errors[field] = '1 이상 입력해주세요.';
  };
  checkCount('contextWindow');
  if (chat) checkCount('maxOutputTokens');
  else checkCount('embeddingDimensions');

  if (draft.imageInput === null) errors.imageInput = CHOOSE;

  const checkPrice = (field: 'priceInput' | 'priceOutput') => {
    if (!draft[field]) errors[field] = REQUIRED;
    else if (Number.isNaN(Number(draft[field]))) errors[field] = '숫자를 입력해주세요.';
  };
  checkPrice('priceInput');
  if (chat) checkPrice('priceOutput');

  if (chat && draft.optionInput.trim()) {
    errors.optionInput = parseOptionInput(draft.optionInput, draft.reasoningOptions).error ?? PENDING_OPTION;
  }
  if (chat && draft.reasoningOptions.length > 0) {
    if (!draft.reasoningOptions.includes(draft.reasoningDefault)) errors.reasoningDefault = CHOOSE;
    if (!draft.reasoningOptions.includes(draft.reasoningValue)) errors.reasoningValue = CHOOSE;
  }

  // 출력 토큰 배수: up to 99.99 (2 whole digits and 2 decimals, enforced while typing), at least 0.01.
  if (applies(draft, 'outputTokenFactor')) {
    const factor = draft.outputTokenFactor;
    if (!factor) errors.outputTokenFactor = REQUIRED;
    else if (Number.isNaN(Number(factor))) errors.outputTokenFactor = '숫자를 입력해주세요.';
    else if (Number(factor) < 0.01) errors.outputTokenFactor = '0.01 이상 입력해주세요.';
  }
  return errors;
}

const applies = (draft: ModelDraft, key: RequestOptionKey) => optionApplies(key, draft.type, draft.provider);

/** API 요청 옵션 to save: the draft's value where the option applies, the default everywhere else. */
function requestOptionsFromDraft(draft: ModelDraft): RequestOptions {
  const pick = <K extends RequestOptionKey>(key: K, value: RequestOptions[K]) => (applies(draft, key) ? value : DEFAULT_REQUEST_OPTIONS[key]);
  return {
    thinking: pick('thinking', draft.thinking === '' ? null : draft.thinking),
    outputTokenFactor: pick('outputTokenFactor', Number(draft.outputTokenFactor)),
    stripSchemaLengths: pick('stripSchemaLengths', draft.stripSchemaLengths),
    explicitCacheMode: pick('explicitCacheMode', draft.explicitCacheMode),
    sendPromptCacheKey: pick('sendPromptCacheKey', draft.sendPromptCacheKey),
    sendServiceTier: pick('sendServiceTier', draft.sendServiceTier),
  };
}

/**
 * Model fields from a valid draft. Each type drops the values only the other one has, and API 요청 옵션 that do not
 * apply to the type or 공급사 are saved as their defaults.
 */
export function fieldsFromDraft(draft: ModelDraft): ModelFields {
  if (draft.provider === '') throw new Error('fieldsFromDraft: 공급사 is not chosen; validate the draft first.');
  if (draft.imageInput === null) throw new Error('fieldsFromDraft: 이미지 입력 is not chosen; validate the draft first.');
  const chat = draft.type === 'CHAT';
  return {
    name: draft.name.trim(),
    provider: draft.provider,
    type: draft.type,
    reasoning:
      chat && draft.reasoningOptions.length > 0
        ? { options: [...draft.reasoningOptions], defaultValue: draft.reasoningDefault, value: draft.reasoningValue }
        : null,
    contextWindow: Number(draft.contextWindow),
    maxOutputTokens: chat ? Number(draft.maxOutputTokens) : null,
    imageInput: draft.imageInput,
    embeddingDimensions: chat ? null : Number(draft.embeddingDimensions),
    price: { input: Number(draft.priceInput), output: chat ? Number(draft.priceOutput) : null },
    requestOptions: requestOptionsFromDraft(draft),
  };
}

/** What a draft would save: values that do not apply to the chosen type (or 공급사) are left out. */
function comparable(draft: ModelDraft) {
  const chat = draft.type === 'CHAT';
  const number = (value: string) => (value === '' ? '' : String(Number(value)));
  const options = requestOptionsFromDraft(draft);
  return JSON.stringify([
    draft.name.trim(),
    draft.provider,
    draft.type,
    number(draft.contextWindow),
    chat ? number(draft.maxOutputTokens) : '',
    draft.imageInput,
    chat ? '' : number(draft.embeddingDimensions),
    number(draft.priceInput),
    chat ? number(draft.priceOutput) : '',
    chat ? draft.reasoningOptions : [],
    chat ? draft.optionInput.trim() : '',
    chat ? draft.reasoningDefault : '',
    chat ? draft.reasoningValue : '',
    // API 요청 옵션: the saved values; the typed 배수 compares as a number ('1.2' = '1.20').
    applies(draft, 'outputTokenFactor') ? number(draft.outputTokenFactor) : options.outputTokenFactor,
    options.thinking,
    options.stripSchemaLengths,
    options.explicitCacheMode,
    options.sendPromptCacheKey,
    options.sendServiceTier,
  ]);
}

export function draftsEqual(a: ModelDraft, b: ModelDraft): boolean {
  return comparable(a) === comparable(b);
}

/** Each value fits default_effort varchar(20), since any value can become the 공급사 기본값. */
const MAX_OPTION_LENGTH = 20;
/** All values, joined with commas, fit efforts varchar(100). */
const MAX_OPTIONS_TOTAL = 100;

/**
 * Reads what the admin typed into the 선택 가능 값 field: one value, or several separated by commas
 * ('low, medium, high'). Values are API strings, so they may not contain spaces or repeat (ignoring case).
 */
export function parseOptionInput(text: string, existing: readonly string[]): { values: string[]; error?: string } {
  const values = text
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  if (values.some((value) => /\s/.test(value))) return { values: [], error: '값에는 공백을 넣을 수 없습니다. 여러 값은 쉼표로 구분해주세요.' };
  if (values.some((value) => value.length > MAX_OPTION_LENGTH)) return { values: [], error: `값은 ${MAX_OPTION_LENGTH}자 이내로 입력해주세요.` };
  const seen = existing.map((value) => value.toLowerCase());
  for (const value of values) {
    // The particle follows the Korean word 값, so it is right for any value ('none' 값은, 'low' 값은).
    if (seen.includes(value.toLowerCase())) return { values: [], error: `'${value}' 값은 이미 추가되어 있습니다.` };
    seen.push(value.toLowerCase());
  }
  if ([...existing, ...values].join(',').length > MAX_OPTIONS_TOTAL) {
    return { values: [], error: `선택 가능 값은 쉼표를 포함해 모두 ${MAX_OPTIONS_TOTAL}자 이내로 입력해주세요.` };
  }
  return { values };
}

/**
 * Adds what is typed in the 선택 가능 값 field to the end of the list and empties the field.
 * Returns the error instead when it cannot be added (the field keeps the text).
 */
export function commitOptionInput(draft: ModelDraft): { draft: ModelDraft; added: string[] } | { error: string } {
  const { values, error } = parseOptionInput(draft.optionInput, draft.reasoningOptions);
  if (error) return { error };
  return { draft: { ...draft, reasoningOptions: [...draft.reasoningOptions, ...values], optionInput: '' }, added: values };
}

/** Removes a 선택 가능 값; a default or value that used it is cleared. */
export function removeReasoningOption(draft: ModelDraft, value: string): ModelDraft {
  return {
    ...draft,
    reasoningOptions: draft.reasoningOptions.filter((option) => option !== value),
    reasoningDefault: draft.reasoningDefault === value ? '' : draft.reasoningDefault,
    reasoningValue: draft.reasoningValue === value ? '' : draft.reasoningValue,
  };
}

/** Errors of the fields the admin has already been through (all of them when `all`). */
export function visibleErrors(errors: DraftErrors, touched: readonly DraftField[], all = false): DraftErrors {
  if (all) return errors;
  return Object.fromEntries(Object.entries(errors).filter(([field]) => touched.includes(field as DraftField)));
}

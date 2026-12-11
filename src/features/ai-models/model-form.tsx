import { useId, useRef, useState, type ReactNode } from 'react';
import { LuX } from 'react-icons/lu';
import { Button } from '../../components/ui/button';
import {
  FieldError,
  FieldLabel,
  NumericInput,
  RadioGroup,
  SelectInput,
  Switch,
  TextInput,
  type RadioOption,
} from '../../components/ui/form-controls';
import { cn } from '../../lib/cn';
import type { ModelType, Provider, ThinkingMode } from '../../types/ai-model';
import {
  commitOptionInput,
  parseOptionInput,
  removeReasoningOption,
  type DraftErrors,
  type DraftField,
  type ModelDraft,
} from './model-draft';
import { MODEL_TYPE_LABEL, MODEL_TYPES } from './model-types';
import { PROVIDERS } from './providers';
import {
  FACTOR_DESCRIPTION,
  FACTOR_LABEL,
  SWITCH_OPTIONS,
  THINKING_CHOICES,
  THINKING_DESCRIPTION,
  THINKING_LABEL,
  optionApplies,
  type RequestOptionKey,
} from './request-options';

/** 'stacked': labels above the controls (모델 추가 dialog). 'rows': a label column like the drawer's 기본 정보. */
export type FormLayout = 'stacked' | 'rows';

export interface ModelFormProps {
  draft: ModelDraft;
  /** Errors to show, already limited to the fields the admin has been through. */
  errors: DraftErrors;
  layout: FormLayout;
  /** Saving: the controls keep focus but ignore input. */
  busy?: boolean;
  /** Every error is being shown (after a close attempt), including ones normally held back while typing. */
  showAllErrors?: boolean;
  onChange: (draft: ModelDraft) => void;
  onTouch: (...fields: DraftField[]) => void;
}

interface FieldProps {
  layout: FormLayout;
  /** The control the label names; a group of controls (radio buttons) gives `labelId` instead. */
  htmlFor?: string;
  labelId?: string;
  label: ReactNode;
  hint?: ReactNode;
  required?: boolean;
  error?: string;
  errorId?: string;
  children: ReactNode;
}

function Field({ layout, htmlFor, labelId, label, hint, required, error, errorId, children }: FieldProps) {
  const message = error && errorId ? <FieldError id={errorId}>{error}</FieldError> : null;
  if (layout === 'rows') {
    return (
      <div className="flex items-start gap-3 py-2">
        <FieldLabel
          htmlFor={htmlFor}
          id={labelId}
          required={required}
          hint={hint}
          className="w-28 shrink-0 py-2 leading-5 font-normal text-subtle"
        >
          {label}
        </FieldLabel>
        <div className="min-w-0 flex-1">
          {children}
          {message}
        </div>
      </div>
    );
  }
  return (
    <div className="min-w-0">
      <FieldLabel htmlFor={htmlFor} id={labelId} required={required} hint={hint} className="mb-1.5">
        {label}
      </FieldLabel>
      {children}
      {message}
    </div>
  );
}

/** Row that cannot be edited here (활성화, 등록일), drawn like the view mode rows. */
function ReadOnlyRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-2.5 text-sm">
      <span className="w-28 shrink-0 text-subtle">{label}</span>
      <div className="min-w-0 flex-1 text-ink">{children}</div>
    </div>
  );
}

/** ids and aria wiring for one draft field. */
function useFieldIds(errors: DraftErrors, onTouch: (...fields: DraftField[]) => void) {
  const base = useId();
  const id = (field: DraftField) => `${base}-${field}`;
  const errorId = (field: DraftField) => `${id(field)}-error`;
  const wire = (field: DraftField, describedBy = errorId(field)) => ({
    id: id(field),
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? describedBy : undefined,
    onBlur: () => onTouch(field),
  });
  return { base, id, errorId, wire };
}

interface ModelFormFieldsProps extends ModelFormProps {
  /** Drawer only: the rows that stay read-only while editing. */
  readOnly?: { active: ReactNode; registeredAt: string };
}

/** price_in / price_out numeric(12,6). */
const PRICE_INTEGER_DIGITS = 6;

const IMAGE_INPUT_OPTIONS: readonly RadioOption<boolean>[] = [
  { value: true, label: '포함' },
  { value: false, label: '미포함' },
];

/** 기본 정보: 모델명, 공급사, 모델 타입, Context 길이, 최대 출력 토큰, 이미지 입력, 임베딩 최대 차원 (Embedding only), 단가. */
export function ModelFormFields({ draft, errors, layout, busy, onChange, onTouch, readOnly }: ModelFormFieldsProps) {
  const { base, id, errorId, wire } = useFieldIds(errors, onTouch);
  const chat = draft.type === 'CHAT';
  const update = (patch: Partial<ModelDraft>) => {
    if (!busy) onChange({ ...draft, ...patch });
  };

  // 모델명 is the model ID that PROBA sends to the provider API.
  const name = (
    <Field layout={layout} htmlFor={id('name')} label="모델명" required error={errors.name} errorId={errorId('name')}>
      <TextInput
        {...wire('name')}
        data-autofocus
        aria-required
        maxLength={100}
        spellCheck={false}
        placeholder="모델 ID를 입력해주세요. (예: gpt-6.2-sol)"
        readOnly={busy}
        value={draft.name}
        onChange={(event) => update({ name: event.target.value })}
      />
    </Field>
  );

  const provider = (
    <Field layout={layout} htmlFor={id('provider')} label="공급사" required error={errors.provider} errorId={errorId('provider')}>
      <SelectInput
        {...wire('provider')}
        aria-required
        aria-disabled={busy || undefined}
        value={draft.provider}
        onChange={(event) => {
          update({ provider: event.target.value as Provider });
          // 모델명 is unique per 공급사: a filled-in 모델명 may now be a duplicate, so show its error right away.
          if (draft.name.trim()) onTouch('name');
        }}
      >
        <option value="" disabled>
          선택해주세요.
        </option>
        {PROVIDERS.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </SelectInput>
    </Field>
  );

  const type = (
    <Field layout={layout} htmlFor={id('type')} label="모델 타입" required>
      <SelectInput
        {...wire('type')}
        aria-required
        aria-disabled={busy || undefined}
        value={draft.type}
        onChange={(event) => update({ type: event.target.value as ModelType })}
      >
        {MODEL_TYPES.map((item) => (
          <option key={item} value={item}>
            {MODEL_TYPE_LABEL[item]}
          </option>
        ))}
      </SelectInput>
    </Field>
  );

  const contextWindow = (
    <Field layout={layout} htmlFor={id('contextWindow')} label="Context 길이" required error={errors.contextWindow} errorId={errorId('contextWindow')}>
      <NumericInput
        {...wire('contextWindow')}
        aria-required
        maxLength={9}
        suffix="토큰"
        readOnly={busy}
        value={draft.contextWindow}
        onValueChange={(value) => update({ contextWindow: value })}
      />
    </Field>
  );

  // Embedding models return vectors: no 최대 출력 토큰 and no output price.
  const maxOutputTokens = (
    <Field
      layout={layout}
      htmlFor={id('maxOutputTokens')}
      label="최대 출력 토큰"
      required={chat}
      error={chat ? errors.maxOutputTokens : undefined}
      errorId={errorId('maxOutputTokens')}
    >
      <NumericInput
        {...wire('maxOutputTokens')}
        aria-required={chat || undefined}
        maxLength={9}
        suffix={chat ? '토큰' : undefined}
        disabled={!chat}
        placeholder={chat ? undefined : '-'}
        readOnly={busy}
        value={chat ? draft.maxOutputTokens : ''}
        onValueChange={(value) => update({ maxOutputTokens: value })}
      />
    </Field>
  );

  // 이미지 입력: every 모델 타입. In the modal it shares a row with 임베딩 최대 차원 (Embedding); there its radios are
  // centred on the 36px number field next to them, and on their own (Chat) they sit right under their label.
  const imageInputLabelId = `${id('imageInput')}-label`;
  const imageInput = (
    <Field
      layout={layout}
      labelId={imageInputLabelId}
      label="이미지 입력"
      required
      error={errors.imageInput}
      errorId={errorId('imageInput')}
    >
      <RadioGroup
        name={id('imageInput')}
        options={IMAGE_INPUT_OPTIONS}
        value={draft.imageInput}
        onValueChange={(value) => update({ imageInput: value })}
        labelledBy={imageInputLabelId}
        describedBy={errors.imageInput ? errorId('imageInput') : undefined}
        invalid={Boolean(errors.imageInput)}
        required
        busy={busy}
        onBlur={() => onTouch('imageInput')}
        // The drawer keeps the 36px group so it lines up with the label column.
        className={layout === 'stacked' && chat ? 'h-auto' : undefined}
      />
    </Field>
  );

  // 임베딩 최대 차원: Embedding only.
  const embeddingDimensions = chat ? null : (
    <Field
      layout={layout}
      htmlFor={id('embeddingDimensions')}
      label="임베딩 최대 차원"
      required
      error={errors.embeddingDimensions}
      errorId={errorId('embeddingDimensions')}
    >
      <NumericInput
        {...wire('embeddingDimensions')}
        aria-required
        maxLength={9}
        suffix="차원"
        readOnly={busy}
        value={draft.embeddingDimensions}
        onValueChange={(value) => update({ embeddingDimensions: value })}
      />
    </Field>
  );

  const priceErrorId = `${base}-price-error`;
  const price = (
    <Field
      layout={layout}
      htmlFor={id('priceInput')}
      label="단가"
      required
      hint={
        layout === 'rows' ? (
          <span className="block text-xs text-faint">1M 토큰당</span>
        ) : (
          <span className="ml-1 font-normal text-faint">(1M 토큰당)</span>
        )
      }
      error={errors.priceInput ?? (chat ? errors.priceOutput : undefined)}
      errorId={priceErrorId}
    >
      {/* The group name carries the units, which the inputs' own names (입력 단가, 출력 단가) leave out.
          In the modal the two halves line up with the two-column grid above (gap-x-3).
          Prices fit price_in / price_out numeric(12,6): at most 6 whole digits (and 4 decimals here). */}
      <div role="group" aria-label="단가 (USD, 1M 토큰당)" className={cn('flex', layout === 'stacked' ? 'gap-3' : 'gap-2')}>
        <NumericInput
          {...wire('priceInput', priceErrorId)}
          aria-label="입력 단가"
          aria-required
          decimal
          maxIntegerDigits={PRICE_INTEGER_DIGITS}
          prefix="입력"
          suffix="USD"
          maxLength={11}
          readOnly={busy}
          value={draft.priceInput}
          onValueChange={(value) => update({ priceInput: value })}
        />
        <NumericInput
          {...wire('priceOutput', priceErrorId)}
          aria-label="출력 단가"
          aria-required={chat || undefined}
          decimal
          maxIntegerDigits={PRICE_INTEGER_DIGITS}
          prefix="출력"
          suffix={chat ? 'USD' : undefined}
          maxLength={11}
          disabled={!chat}
          placeholder={chat ? undefined : '-'}
          readOnly={busy}
          value={chat ? draft.priceOutput : ''}
          onValueChange={(value) => update({ priceOutput: value })}
        />
      </div>
    </Field>
  );

  if (layout === 'rows') {
    return (
      <>
        {name}
        {provider}
        {type}
        {readOnly && <ReadOnlyRow label="활성화">{readOnly.active}</ReadOnlyRow>}
        {contextWindow}
        {maxOutputTokens}
        {imageInput}
        {embeddingDimensions}
        {price}
        {readOnly && <ReadOnlyRow label="등록일">{readOnly.registeredAt}</ReadOnlyRow>}
      </>
    );
  }
  // Model IDs can be long ('text-embedding-3-large'): 모델명 gets the full width.
  // Row 4: 이미지 입력 in the left column and, for Embedding, 임베딩 최대 차원 in the right one; 단가 starts the next row.
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4">
      <div className="col-span-2">{name}</div>
      {provider}
      {type}
      {contextWindow}
      {maxOutputTokens}
      {imageInput}
      {embeddingDimensions}
      <div className="col-span-2">{price}</div>
    </div>
  );
}

/**
 * 추론 강도값 (Chat models): the admin writes the 선택 가능 값 (one per entry, or several separated by commas),
 * then picks the 공급사 기본값 and the value PROBA sends from that list.
 */
export function ReasoningFields({ draft, errors, layout, busy, showAllErrors, onChange, onTouch }: ModelFormProps) {
  const { base, id, errorId, wire } = useFieldIds(errors, onTouch);
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputFocused, setInputFocused] = useState(false);
  /** Read out after adding or removing values (the list itself changes silently). */
  const [status, setStatus] = useState('');
  const options = draft.reasoningOptions;
  const hasOptions = options.length > 0;
  const inputId = `${base}-option-input`;
  const inputErrorId = `${inputId}-error`;
  const noneHintId = `${base}-none-hint`;

  // Text that is fine but not added yet is not flagged while the admin is typing in the field (only once
  // they leave it, or after a close attempt); a value that cannot be added is flagged right away.
  const pendingOnly = draft.optionInput.trim() !== '' && !parseOptionInput(draft.optionInput, options).error;
  const inputError = pendingOnly && inputFocused && !showAllErrors ? undefined : errors.optionInput;

  const commit = () => {
    if (busy || !draft.optionInput.trim()) return;
    const result = commitOptionInput(draft);
    if ('error' in result) {
      onTouch('optionInput');
      return;
    }
    onChange(result.draft);
    setStatus(`${result.added.join(', ')} 추가함`);
  };

  const remove = (value: string) => {
    if (busy) return;
    const next = removeReasoningOption(draft, value);
    onChange(next);
    setStatus(`${value} 삭제함`);
    // Removing the chosen default or value clears it: show that it needs a new choice.
    const cleared = (['reasoningDefault', 'reasoningValue'] as const).filter((field) => draft[field] !== '' && next[field] === '');
    if (cleared.length > 0) onTouch(...cleared);
    // The removed chip's button is gone: keep focus in the field instead of dropping it to <body>.
    inputRef.current?.focus();
  };

  // The value list marks the provider default, as the drawer's view mode does.
  const choices = (kind: 'default' | 'value') => (
    <>
      <option value="" disabled>
        {hasOptions ? '선택해주세요.' : '-'}
      </option>
      {options.map((option) => (
        <option key={option} value={option}>
          {kind === 'value' && option === draft.reasoningDefault ? `${option} (기본값)` : option}
        </option>
      ))}
    </>
  );

  const optionsField = (
    <Field layout={layout} htmlFor={inputId} label="선택 가능 값">
      <div className="flex gap-2">
        <TextInput
          ref={inputRef}
          id={inputId}
          maxLength={200}
          spellCheck={false}
          placeholder="값을 입력하고 Enter (예: low, medium, high)"
          aria-invalid={inputError ? true : undefined}
          aria-describedby={inputError ? inputErrorId : hasOptions ? undefined : noneHintId}
          readOnly={busy}
          value={draft.optionInput}
          onChange={(event) => {
            if (!busy) onChange({ ...draft, optionInput: event.target.value });
          }}
          onKeyDown={(event) => {
            // Enter that finishes an IME composition (Hangul) is not a submit.
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
            // Enter adds the typed values instead of submitting the form; an empty field submits as usual.
            if (event.key === 'Enter' && draft.optionInput.trim()) {
              event.preventDefault();
              commit();
            }
          }}
          onFocus={() => setInputFocused(true)}
          onBlur={() => {
            setInputFocused(false);
            onTouch('optionInput');
          }}
        />
        {/* mousedown keeps focus in the field: a blur would show the field's message and move this button mid-click. */}
        <Button
          variant="outline"
          size="lg"
          className="shrink-0"
          aria-disabled={busy || undefined}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            commit();
            inputRef.current?.focus();
          }}
        >
          값 추가
        </Button>
      </div>
      {/* Right under the field it is about (above the added values), and announced when it appears. */}
      {inputError && (
        <FieldError id={inputErrorId} live>
          {inputError}
        </FieldError>
      )}
      <p role="status" className="sr-only">
        {status}
      </p>
      {hasOptions ? (
        <ul role="list" aria-label="추가한 선택 가능 값" className="mt-2 flex flex-wrap gap-1.5">
          {options.map((option) => (
            <li
              key={option}
              className="inline-flex h-7 items-center gap-0.5 rounded-md border border-edge bg-canvas pr-1 pl-2.5 text-[13px] text-ink"
            >
              {option}
              <button
                type="button"
                aria-label={`${option} 삭제`}
                aria-disabled={busy || undefined}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => remove(option)}
                className="grid size-5 cursor-pointer place-items-center rounded-sm text-subtle outline-hidden hover:bg-mist hover:text-ink focus-visible:ring-2 focus-visible:ring-brand aria-disabled:cursor-not-allowed"
              >
                <LuX aria-hidden className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p id={noneHintId} className="mt-1 text-xs text-subtle">
          추가한 값이 없으면 추론 강도를 지원하지 않는 모델로 저장됩니다.
        </p>
      )}
    </Field>
  );

  const defaultField = (
    <Field
      layout={layout}
      htmlFor={id('reasoningDefault')}
      label="공급사 기본값"
      required={hasOptions}
      error={errors.reasoningDefault}
      errorId={errorId('reasoningDefault')}
    >
      <SelectInput
        {...wire('reasoningDefault')}
        aria-required={hasOptions || undefined}
        aria-disabled={busy || undefined}
        disabled={!hasOptions}
        value={options.includes(draft.reasoningDefault) ? draft.reasoningDefault : ''}
        onChange={(event) => {
          if (busy) return;
          const value = event.target.value;
          // A new model starts on the provider default until another value is chosen.
          onChange({ ...draft, reasoningDefault: value, reasoningValue: draft.reasoningValue || value });
          onTouch('reasoningDefault');
        }}
      >
        {choices('default')}
      </SelectInput>
    </Field>
  );

  const valueField = (
    <Field
      layout={layout}
      htmlFor={id('reasoningValue')}
      label="추론 강도값"
      required={hasOptions}
      error={errors.reasoningValue}
      errorId={errorId('reasoningValue')}
    >
      <SelectInput
        {...wire('reasoningValue')}
        aria-required={hasOptions || undefined}
        aria-disabled={busy || undefined}
        disabled={!hasOptions}
        value={options.includes(draft.reasoningValue) ? draft.reasoningValue : ''}
        onChange={(event) => {
          if (busy) return;
          onChange({ ...draft, reasoningValue: event.target.value });
          onTouch('reasoningValue');
        }}
      >
        {choices('value')}
      </SelectInput>
    </Field>
  );

  if (layout === 'rows') {
    return (
      <>
        {optionsField}
        {defaultField}
        {valueField}
      </>
    );
  }
  return (
    <div className="space-y-4">
      {optionsField}
      <div className="grid grid-cols-2 gap-x-3 gap-y-4">
        {defaultField}
        {valueField}
      </div>
    </div>
  );
}

interface OptionRowProps {
  layout: FormLayout;
  htmlFor: string;
  label: string;
  required?: boolean;
  description: string;
  descriptionId: string;
  error?: string;
  errorId?: string;
  /** Switch rows: a press keeps focus where it is (see Switch); the label then toggles the switch. */
  keepFocusOnPress?: boolean;
  children: ReactNode;
}

/** One API 요청 옵션, laid out like the real app's ToggleRow: label and description on the left, the control on the right. */
function OptionRow({ layout, htmlFor, label, required, description, descriptionId, error, errorId, keepFocusOnPress, children }: OptionRowProps) {
  return (
    <div
      className="flex items-start justify-between gap-4 py-3"
      onMouseDown={keepFocusOnPress ? (event) => event.preventDefault() : undefined}
    >
      <div className="min-w-0">
        <FieldLabel
          htmlFor={htmlFor}
          required={required}
          className={cn(layout === 'rows' && 'font-normal text-subtle', keepFocusOnPress && 'cursor-pointer')}
        >
          {label}
        </FieldLabel>
        <p id={descriptionId} className="mt-0.5 text-xs text-faint">
          {description}
        </p>
      </div>
      {/* Top-aligned, so a message under the control grows the row downward without moving the label; the control
          is centred on the 38px label + description block. */}
      <div className="w-40 shrink-0">
        <div className="grid min-h-[38px] items-center">{children}</div>
        {error && errorId && <FieldError id={errorId}>{error}</FieldError>}
      </div>
    </div>
  );
}

/**
 * API 요청 옵션 (Chat models): only the options of the chosen 공급사 — Anthropic: Thinking 방식, 출력 토큰 배수;
 * OpenAI: four switches; Google: service_tier 보내기. The others are not shown and are saved as their defaults.
 */
export function RequestOptionsFields({ draft, errors, layout, busy, onChange, onTouch }: ModelFormProps) {
  const { id, errorId } = useFieldIds(errors, onTouch);
  const applies = (key: RequestOptionKey) => optionApplies(key, draft.type, draft.provider);
  const update = (patch: Partial<ModelDraft>) => {
    if (!busy) onChange({ ...draft, ...patch });
  };
  const descriptionId = (key: RequestOptionKey) => `${id(key)}-description`;

  if (!draft.provider) {
    return <p className="text-xs text-subtle">공급사를 고르면 공급사별 요청 옵션이 나옵니다.</p>;
  }

  const factorError = errors.outputTokenFactor;
  const rows: ReactNode[] = [];
  if (applies('thinking')) {
    rows.push(
      <OptionRow
        key="thinking"
        layout={layout}
        htmlFor={id('thinking')}
        label={THINKING_LABEL}
        description={THINKING_DESCRIPTION}
        descriptionId={descriptionId('thinking')}
      >
        <SelectInput
          id={id('thinking')}
          aria-describedby={descriptionId('thinking')}
          aria-disabled={busy || undefined}
          value={draft.thinking || 'none'}
          onChange={(event) => {
            const value = event.target.value as ThinkingMode | 'none';
            update({ thinking: value === 'none' ? '' : value });
          }}
          onBlur={() => onTouch('thinking')}
        >
          {THINKING_CHOICES.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </SelectInput>
      </OptionRow>,
    );
  }
  if (applies('outputTokenFactor')) {
    rows.push(
      <OptionRow
        key="outputTokenFactor"
        layout={layout}
        htmlFor={id('outputTokenFactor')}
        label={FACTOR_LABEL}
        required
        description={FACTOR_DESCRIPTION}
        descriptionId={descriptionId('outputTokenFactor')}
        error={factorError}
        errorId={errorId('outputTokenFactor')}
      >
        {/* output_token_factor numeric(4,2): 2 whole digits and 2 decimals, so at most 99.99. */}
        <NumericInput
          id={id('outputTokenFactor')}
          aria-required
          aria-invalid={factorError ? true : undefined}
          aria-describedby={factorError ? `${descriptionId('outputTokenFactor')} ${errorId('outputTokenFactor')}` : descriptionId('outputTokenFactor')}
          decimal
          fractionDigits={2}
          maxIntegerDigits={2}
          maxLength={5}
          suffix="배"
          readOnly={busy}
          value={draft.outputTokenFactor}
          onValueChange={(value) => update({ outputTokenFactor: value })}
          onBlur={() => onTouch('outputTokenFactor')}
        />
      </OptionRow>,
    );
  }
  for (const option of SWITCH_OPTIONS) {
    if (!applies(option.key)) continue;
    rows.push(
      <OptionRow
        key={option.key}
        layout={layout}
        htmlFor={id(option.key)}
        label={option.label}
        description={option.description}
        descriptionId={descriptionId(option.key)}
        keepFocusOnPress
      >
        <div className="flex justify-end">
          <Switch
            id={id(option.key)}
            aria-describedby={descriptionId(option.key)}
            busy={busy}
            checked={draft[option.key]}
            onCheckedChange={(checked) => update({ [option.key]: checked })}
          />
        </div>
      </OptionRow>,
    );
  }
  return <div className={cn('divide-y divide-hairline', layout === 'stacked' && '-my-3')}>{rows}</div>;
}

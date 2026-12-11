import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { LuChevronRight, LuLoaderCircle, LuPencil } from 'react-icons/lu';
import { TbInfoCircle } from 'react-icons/tb';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { NoticeBox } from '../../components/ui/notice-box';
import { cn } from '../../lib/cn';
import { formatDimensions, formatPrice, formatTokens } from '../../lib/format';
import { trapTab, useInertOutside } from '../../lib/modal-layer';
import type { AiModel, ReasoningSetting } from '../../types/ai-model';
import type { DraftErrors, DraftField, ModelDraft } from './model-draft';
import { ModelFormFields, ReasoningFields, RequestOptionsFields } from './model-form';
import { ActiveBadge, ModelTypeBadge } from './model-badges';
import {
  FACTOR_LABEL,
  SWITCH_OPTIONS,
  THINKING_LABEL,
  factorText,
  optionApplies,
  switchText,
  thinkingText,
  type RequestOptionKey,
} from './request-options';

interface AiModelDrawerProps {
  model: AiModel;
  /** Playing the close animation; the page unmounts the drawer on onExited. */
  closing: boolean;
  editing: boolean;
  draft: ModelDraft | null;
  /** Errors to show in the form. */
  errors: DraftErrors;
  /** Every error is shown (after trying to close with an invalid draft). */
  showAllErrors: boolean;
  /** Changed and valid: 저장 is enabled. */
  canSave: boolean;
  saving: boolean;
  onStartEdit: () => void;
  onDraftChange: (draft: ModelDraft) => void;
  onTouch: (...fields: DraftField[]) => void;
  onCancelEdit: () => void;
  onSave: () => void;
  /** Close request (close button, Escape, click outside). The page decides whether to ask first. */
  onClose: () => void;
  onExited: () => void;
}

/**
 * AI 모델 상세 조회 + 수정 (기본 정보, 추론 강도값, API 요청 옵션), laid out like the 테스트케이스 상세 drawer:
 * full-height 600px sheet sliding in from the right over a dimmed backdrop; clicking the backdrop closes it.
 */
export function AiModelDrawer({
  model,
  closing,
  editing,
  draft,
  errors,
  showAllErrors,
  canSave,
  saving,
  onStartEdit,
  onDraftChange,
  onTouch,
  onCancelEdit,
  onSave,
  onClose,
  onExited,
}: AiModelDrawerProps) {
  const titleId = useId();
  const descriptionId = useId();
  const formId = useId();
  const layerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(editing);
  const [bodyScrollable, setBodyScrollable] = useState(false);

  // Latest callbacks for listeners registered once.
  const callbacks = useRef({ onClose, onExited });
  useEffect(() => {
    callbacks.current = { onClose, onExited };
  }, [onClose, onExited]);

  useInertOutside(true, layerRef);

  // Focus the panel when a model opens, so its title is announced.
  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, [model.id]);

  // Entering edit mode focuses 모델명; leaving it returns focus to the 수정 button.
  useEffect(() => {
    if (editing && !wasEditing.current) {
      panelRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    } else if (!editing && wasEditing.current) {
      editButtonRef.current?.focus();
    }
    wasEditing.current = editing;
  }, [editing]);

  // Escape closes wherever focus is, unless a dialog is open on top (it makes this layer inert).
  useEffect(() => {
    const onDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || layerRef.current?.hasAttribute('inert')) return;
      event.preventDefault();
      callbacks.current.onClose();
    };
    document.addEventListener('keydown', onDocumentKeyDown);
    return () => document.removeEventListener('keydown', onDocumentKeyDown);
  }, []);

  // When the content overflows, make the body a tab stop so keyboard users can scroll it.
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const update = () => setBodyScrollable(body.scrollHeight > body.clientHeight + 1);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(body);
    for (const child of Array.from(body.children)) observer.observe(child);
    return () => observer.disconnect();
  }, [editing, model.id]);

  // Fallback in case animationend does not fire (e.g. the tab is in the background).
  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => callbacks.current.onExited(), 250);
    return () => window.clearTimeout(timer);
  }, [closing]);

  const formProps = draft && { draft, errors, layout: 'rows' as const, busy: saving, showAllErrors, onChange: onDraftChange, onTouch };

  return createPortal(
    <div ref={layerRef} className="fixed inset-0 z-50" onKeyDown={(event: KeyboardEvent) => trapTab(event, panelRef.current)}>
      <div
        aria-hidden
        data-drawer-backdrop
        className={cn('absolute inset-0 bg-black/60', closing ? 'animate-fade-out' : 'animate-fade-in')}
        onMouseDown={(event) => event.preventDefault()} // keep focus inside the drawer
        onClick={(event) => {
          if (event.detail > 1) return; // second click of a double-click
          onClose();
        }}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        data-state={closing ? 'closing' : 'open'}
        onAnimationEnd={(event) => {
          if (closing && event.target === event.currentTarget) onExited();
        }}
        className={cn(
          'absolute inset-y-0 right-0 flex h-dvh w-[600px] max-w-full flex-col rounded-l-2xl bg-white text-sm ring-1 ring-black/10 outline-none',
          closing ? 'animate-drawer-out' : 'animate-drawer-in',
        )}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 left-0 z-10 grid size-8 -translate-x-1/2 cursor-pointer place-items-center rounded-full border border-edge bg-white text-subtle shadow-[0_1px_3px_rgba(0,0,0,0.12)] outline-hidden focus-visible:ring-3 focus-visible:ring-admin/30"
        >
          <LuChevronRight aria-hidden className="size-4" strokeWidth={2.5} />
          <span className="sr-only">닫기</span>
        </button>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[inherit]">
          <div className="shrink-0 border-b border-divider px-6 py-4 text-center">
            <h2 id={titleId} className="truncate text-base font-semibold text-ink">
              {model.name}
            </h2>
            <p id={descriptionId} className="text-xs text-faint">
              AI 모델 상세
            </p>
          </div>

          <div
            ref={bodyRef}
            {...(bodyScrollable ? { tabIndex: 0, role: 'region', 'aria-label': `${model.name} 상세 내용` } : {})}
            className="scrollbar-brand flex min-h-0 flex-1 flex-col overflow-y-auto p-6 outline-hidden focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-admin"
          >
            {editing && formProps ? (
              <form
                id={formId}
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  if (canSave && !saving) onSave();
                }}
                className="flex flex-col gap-5"
              >
                <Section titleId={`${titleId}-info`} title="기본 정보" busy={saving}>
                  <div className="divide-y divide-hairline rounded-xl border border-edge bg-white px-4">
                    <ModelFormFields
                      {...formProps}
                      readOnly={{ active: <ActiveBadge active={model.active} />, registeredAt: model.registeredAt }}
                    />
                  </div>
                </Section>
                <Section titleId={`${titleId}-reasoning`} title="추론 강도값" busy={saving}>
                  {formProps.draft.type === 'CHAT' ? (
                    <div className="divide-y divide-hairline rounded-xl border border-edge bg-white px-4">
                      <ReasoningFields {...formProps} />
                    </div>
                  ) : (
                    <div className="rounded-xl border border-edge bg-white p-4">
                      <Unsupported embedding />
                    </div>
                  )}
                </Section>
                {formProps.draft.type === 'CHAT' && (
                  <Section titleId={`${titleId}-request-options`} title="API 요청 옵션" busy={saving}>
                    <div className="rounded-xl border border-edge bg-white px-4">
                      <RequestOptionsFields {...formProps} />
                    </div>
                  </Section>
                )}
                <NoticeBox items={['변경한 내용은 저장 이후 시작되는 평가 실행부터 적용됩니다.']} />
              </form>
            ) : (
              <div className="flex flex-col gap-5">
                <Section titleId={`${titleId}-info`} title="기본 정보">
                  <dl className="divide-y divide-hairline rounded-xl border border-edge bg-white px-4">
                    <InfoRow label="모델명">{model.name}</InfoRow>
                    <InfoRow label="공급사">{model.provider}</InfoRow>
                    <InfoRow label="모델 타입">
                      <ModelTypeBadge type={model.type} />
                    </InfoRow>
                    <InfoRow label="활성화">
                      <ActiveBadge active={model.active} />
                    </InfoRow>
                    <InfoRow label="Context 길이">{formatTokens(model.contextWindow)}</InfoRow>
                    <InfoRow label="최대 출력 토큰">{formatTokens(model.maxOutputTokens)}</InfoRow>
                    {/* In the same order as 수정: 이미지 입력 for every model, then 임베딩 최대 차원 for Embedding. */}
                    <InfoRow label="이미지 입력">{model.imageInput ? '포함' : '미포함'}</InfoRow>
                    {model.type === 'EMBEDDING' && (
                      <InfoRow label="임베딩 최대 차원">
                        {model.embeddingDimensions === null ? '-' : formatDimensions(model.embeddingDimensions)}
                      </InfoRow>
                    )}
                    <InfoRow label="단가">
                      입력 {formatPrice(model.price.input)}
                      {model.price.output !== null && <> · 출력 {formatPrice(model.price.output)}</>}
                      {' (1M 토큰당)'}
                    </InfoRow>
                    <InfoRow label="등록일">{model.registeredAt}</InfoRow>
                  </dl>
                </Section>
                <Section titleId={`${titleId}-reasoning`} title="추론 강도값">
                  <div className="rounded-xl border border-edge bg-white p-4">
                    {model.reasoning ? (
                      <CurrentReasoning reasoning={model.reasoning} />
                    ) : (
                      <Unsupported embedding={model.type === 'EMBEDDING'} />
                    )}
                  </div>
                </Section>
                {model.type === 'CHAT' && (
                  <Section titleId={`${titleId}-request-options`} title="API 요청 옵션">
                    <RequestOptionsView model={model} />
                  </Section>
                )}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 border-t border-divider px-6 py-4">
            {/* Keys keep React from turning the 수정 button into 취소 (it would animate between the two). */}
            {editing ? (
              <>
                {/* aria-disabled (not disabled) while saving, so keyboard focus is not dropped to <body>. */}
                <Button
                  key="cancel"
                  variant="cancel"
                  size="lg"
                  className="ml-auto min-w-23 rounded-full px-6"
                  aria-disabled={saving || undefined}
                  onClick={saving ? undefined : onCancelEdit}
                >
                  취소
                </Button>
                {/* min-w-28 fits '저장 중' with its spinner, so nothing shifts while saving. */}
                <Button
                  key="save"
                  type="submit"
                  form={formId}
                  variant="navy"
                  size="lg"
                  className="min-w-28 rounded-full px-6"
                  disabled={!canSave}
                  aria-disabled={saving || undefined}
                >
                  {saving ? (
                    <>
                      <LuLoaderCircle className="size-4 animate-spin" aria-hidden />
                      저장 중
                    </>
                  ) : (
                    '저장'
                  )}
                </Button>
              </>
            ) : (
              <Button
                key="edit"
                ref={editButtonRef}
                variant="navy"
                size="lg"
                className="ml-auto min-w-28 rounded-full px-6"
                onClick={onStartEdit}
              >
                <LuPencil className="size-4" aria-hidden />
                수정
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Section({ titleId, title, busy, children }: { titleId: string; title: string; busy?: boolean; children: ReactNode }) {
  return (
    <section aria-labelledby={titleId} aria-busy={busy || undefined}>
      <h3 id={titleId} className="mb-2 text-sm font-semibold text-ink">
        {title}
      </h3>
      {children}
    </section>
  );
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-2.5 text-sm">
      <dt className="w-28 shrink-0 text-subtle">{label}</dt>
      {/* wrap-anywhere: 모델명 is a model ID with no spaces (up to 100 characters), so it may need to break mid-word. */}
      <dd className="min-w-0 flex-1 wrap-anywhere text-ink">{children}</dd>
    </div>
  );
}

function CurrentReasoning({ reasoning }: { reasoning: ReasoningSetting }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-ink">추론 강도값</p>
        <p className="text-sm font-semibold text-ink">{reasoning.value}</p>
      </div>
      <dl className="mt-3 space-y-1.5 border-t border-hairline pt-3 text-xs">
        <div className="flex gap-3">
          <dt className="w-20 shrink-0 text-subtle">선택 가능 값</dt>
          <dd className="text-ink">{reasoning.options.join(' · ')}</dd>
        </div>
        <div className="flex items-center gap-3">
          <dt className="w-20 shrink-0 text-subtle">공급사 기본값</dt>
          <dd className="flex items-center gap-1.5 text-ink">
            {reasoning.defaultValue}
            {reasoning.value === reasoning.defaultValue && <Badge variant="gray">기본값 사용 중</Badge>}
          </dd>
        </div>
      </dl>
    </div>
  );
}

/** API 요청 옵션 of a Chat model: the options of its 공급사, label on the left and value on the right (as in 수정). */
function RequestOptionsView({ model }: { model: AiModel }) {
  const options = model.requestOptions;
  const applies = (key: RequestOptionKey) => optionApplies(key, model.type, model.provider);
  return (
    <dl className="divide-y divide-hairline rounded-xl border border-edge bg-white px-4">
      {applies('thinking') && <OptionInfoRow label={THINKING_LABEL}>{thinkingText(options.thinking)}</OptionInfoRow>}
      {applies('outputTokenFactor') && <OptionInfoRow label={FACTOR_LABEL}>{factorText(options.outputTokenFactor)}배</OptionInfoRow>}
      {SWITCH_OPTIONS.filter((option) => applies(option.key)).map((option) => (
        <OptionInfoRow key={option.key} label={option.label}>
          {switchText(options[option.key])}
        </OptionInfoRow>
      ))}
    </dl>
  );
}

function OptionInfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
      <dt className="text-subtle">{label}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}

function Unsupported({ embedding }: { embedding: boolean }) {
  return (
    <p className="flex items-center gap-2 text-sm font-medium text-ink">
      <TbInfoCircle aria-hidden className="size-4 shrink-0 text-faint" />
      {embedding ? 'Embedding 모델은 추론 강도값이 없습니다.' : '이 모델은 추론 강도 설정을 지원하지 않습니다.'}
    </p>
  );
}

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { LuChevronRight, LuLoaderCircle, LuPencil } from 'react-icons/lu';
import { TbInfoCircle } from 'react-icons/tb';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { NoticeBox } from '../../components/ui/notice-box';
import { cn } from '../../lib/cn';
import { formatPrice, formatTokens } from '../../lib/format';
import { trapTab, useInertOutside } from '../../lib/modal-layer';
import type { AiModel, ReasoningSetting } from '../../types/ai-model';
import { ActiveBadge, ModelTypeBadge } from './model-badges';
import { PROVIDERS, describeLevel } from './providers';
import { ReasoningEditor } from './reasoning-editor';

interface AiModelDrawerProps {
  model: AiModel;
  /** Playing the close animation; the page unmounts the drawer on onExited. */
  closing: boolean;
  editing: boolean;
  draft: string | null;
  dirty: boolean;
  saving: boolean;
  onStartEdit: () => void;
  onDraftChange: (value: string) => void;
  onCancelEdit: () => void;
  onSave: () => void;
  /** Close request (close button, Escape, click outside). The page decides whether to ask first. */
  onClose: () => void;
  onExited: () => void;
}

/**
 * AI 모델 상세 조회 + 추론 설정값 수정, laid out like the 테스트케이스 상세 drawer:
 * full-height 600px sheet sliding in from the right over a dimmed backdrop; clicking the backdrop closes it.
 */
export function AiModelDrawer({
  model,
  closing,
  editing,
  draft,
  dirty,
  saving,
  onStartEdit,
  onDraftChange,
  onCancelEdit,
  onSave,
  onClose,
  onExited,
}: AiModelDrawerProps) {
  const titleId = useId();
  const descriptionId = useId();
  const layerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(editing);
  const [bodyScrollable, setBodyScrollable] = useState(false);
  const provider = PROVIDERS[model.provider];
  const reasoning = model.reasoning;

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

  // Entering edit mode focuses the checked radio; leaving it returns focus to the 수정 button.
  useEffect(() => {
    if (editing && !wasEditing.current) {
      panelRef.current?.querySelector<HTMLInputElement>('input[type="radio"]:checked')?.focus();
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
            className="scrollbar-brand flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-6 outline-hidden focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-admin"
          >
            <section aria-labelledby={`${titleId}-info`}>
              <h3 id={`${titleId}-info`} className="mb-2 text-sm font-semibold text-ink">
                기본 정보
              </h3>
              <dl className="divide-y divide-hairline rounded-xl border border-edge bg-white px-4">
                <InfoRow label="모델명">{model.name}</InfoRow>
                <InfoRow label="모델 공급자">{provider.name}</InfoRow>
                <InfoRow label="모델 타입">
                  <ModelTypeBadge type={model.type} />
                </InfoRow>
                <InfoRow label="활성화">
                  <ActiveBadge active={model.active} />
                </InfoRow>
                <InfoRow label="Context 길이">{formatTokens(model.contextWindow)}</InfoRow>
                <InfoRow label="최대 출력 토큰">{formatTokens(model.maxOutputTokens)}</InfoRow>
                <InfoRow label="단가">
                  입력 {formatPrice(model.price.input, model.price.currency)}
                  {model.price.output !== null && <> · 출력 {formatPrice(model.price.output, model.price.currency)}</>}
                  {' (1M 토큰당)'}
                </InfoRow>
                <InfoRow label="등록일">{model.registeredAt}</InfoRow>
              </dl>
            </section>

            <section aria-labelledby={`${titleId}-reasoning`} aria-busy={saving || undefined}>
              <div className="mb-2 flex h-7 items-center justify-between">
                <h3 id={`${titleId}-reasoning`} className="text-sm font-semibold text-ink">
                  추론 설정값
                </h3>
                {reasoning && !editing && (
                  <Button ref={editButtonRef} variant="outline" size="sm" onClick={onStartEdit}>
                    <LuPencil className="size-3.5" />
                    수정
                  </Button>
                )}
              </div>
              <div className="rounded-xl border border-edge bg-white p-4">
                {!reasoning ? (
                  <Unsupported model={model} />
                ) : editing && draft !== null ? (
                  <div className="space-y-3">
                    <p className="text-sm font-medium text-ink">{provider.reasoningLabel}</p>
                    <ReasoningEditor model={{ ...model, reasoning }} draft={draft} disabled={saving} onChange={onDraftChange} />
                    <NoticeBox items={['변경한 추론 설정값은 저장 이후 시작되는 평가 실행부터 적용됩니다.']} />
                  </div>
                ) : (
                  <CurrentReasoning model={model} reasoning={reasoning} />
                )}
              </div>
            </section>
          </div>

          {editing && (
            <div className="flex shrink-0 items-center gap-2 border-t border-divider px-6 py-4">
              {/* aria-disabled (not disabled) while saving, so keyboard focus is not dropped to <body>. */}
              <Button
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
                variant="navy"
                size="lg"
                className="min-w-28 rounded-full px-6"
                disabled={!dirty}
                aria-disabled={saving || undefined}
                onClick={saving ? undefined : onSave}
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
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-2.5 text-sm">
      <dt className="w-28 shrink-0 text-subtle">{label}</dt>
      <dd className="min-w-0 flex-1 text-ink">{children}</dd>
    </div>
  );
}

function CurrentReasoning({ model, reasoning }: { model: AiModel; reasoning: ReasoningSetting }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-ink">{PROVIDERS[model.provider].reasoningLabel}</p>
        <p className="text-sm font-semibold text-ink">{reasoning.value}</p>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-subtle">{describeLevel(model.provider, reasoning.value)}</p>
      <dl className="mt-3 space-y-1.5 border-t border-hairline pt-3 text-xs">
        <div className="flex gap-3">
          <dt className="w-20 shrink-0 text-subtle">선택 가능 값</dt>
          <dd className="text-ink">{reasoning.options.join(' · ')}</dd>
        </div>
        <div className="flex items-center gap-3">
          <dt className="w-20 shrink-0 text-subtle">공급자 기본값</dt>
          <dd className="flex items-center gap-1.5 text-ink">
            {reasoning.defaultValue}
            {reasoning.value === reasoning.defaultValue && <Badge variant="gray">기본값 사용 중</Badge>}
          </dd>
        </div>
      </dl>
    </div>
  );
}

function Unsupported({ model }: { model: AiModel }) {
  const embedding = model.type === 'EMBEDDING';
  return (
    <div className="flex items-start gap-2 text-sm text-subtle">
      <TbInfoCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-faint" />
      <div>
        <p className="font-medium text-ink">
          {embedding ? '임베딩 모델은 추론 설정값이 없습니다.' : '이 모델은 추론 강도 설정을 지원하지 않습니다.'}
        </p>
        <p className="mt-1 text-xs leading-relaxed">
          {embedding
            ? '텍스트를 벡터로 변환하는 모델이라 추론 강도 파라미터를 보내지 않습니다.'
            : '추론(Reasoning) 기능이 없는 모델이라 공급자 기본 동작으로 호출합니다.'}
        </p>
      </div>
    </div>
  );
}

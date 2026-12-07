import { Badge } from '../../components/ui/badge';
import { cn } from '../../lib/cn';
import type { AiModel, ReasoningSetting } from '../../types/ai-model';
import { PROVIDERS, describeLevel } from './providers';

interface ReasoningEditorProps {
  model: AiModel & { reasoning: ReasoningSetting };
  draft: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

/**
 * Radio list of the model's allowed reasoning-strength values (native radios → arrow-key support).
 * While saving it is aria-disabled rather than disabled, so a focused radio keeps keyboard focus.
 */
export function ReasoningEditor({ model, draft, disabled, onChange }: ReasoningEditorProps) {
  const { reasoning } = model;
  return (
    <fieldset aria-disabled={disabled || undefined} className="min-w-0">
      <legend className="sr-only">{PROVIDERS[model.provider].reasoningLabel} 선택</legend>
      <div className="space-y-2">
        {reasoning.options.map((option) => {
          const checked = option === draft;
          return (
            <label
              key={option}
              className={cn(
                'relative flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors',
                'has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-admin',
                checked ? 'border-admin bg-admin/5 forced-colors:border-[Highlight]' : 'border-edge bg-white hover:bg-canvas',
                disabled && 'cursor-not-allowed opacity-60',
              )}
            >
              <input
                type="radio"
                name={`reasoning-${model.id}`}
                value={option}
                checked={checked}
                aria-disabled={disabled || undefined}
                onChange={() => {
                  if (!disabled) onChange(option);
                }}
                className="sr-only"
              />
              <span
                aria-hidden
                className={cn(
                  'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border bg-white',
                  checked ? 'border-admin' : 'border-shade',
                )}
              >
                {checked && <span className="size-2 rounded-full bg-admin forced-color-adjust-none forced-colors:bg-[Highlight]" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-medium text-ink">{option}</span>
                  {option === reasoning.defaultValue && <Badge variant="gray">기본값</Badge>}
                  {option === reasoning.value && <Badge variant="violet">현재 설정</Badge>}
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-subtle">{describeLevel(model.provider, option)}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

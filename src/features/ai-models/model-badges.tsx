import { Badge } from '../../components/ui/badge';
import type { ModelType } from '../../types/ai-model';
import { MODEL_TYPE_LABEL } from './providers';

export function ModelTypeBadge({ type }: { type: ModelType }) {
  return (
    <Badge variant={type === 'GENERAL' ? 'violet' : 'teal'} size="cs">
      {MODEL_TYPE_LABEL[type]}
    </Badge>
  );
}

/** Same status badge as the 조직 관리 / 사용자 관리 상태 column. */
export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <Badge variant={active ? 'blue' : 'red'} size="cs">
      {active ? '활성' : '비활성'}
    </Badge>
  );
}

import type { MouseEvent } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import type { AiModel } from '../../types/ai-model';
import { ManageMenu } from './manage-menu';
import { ActiveBadge, ModelTypeBadge } from './model-badges';
import { PROVIDERS } from './providers';

interface AiModelTableProps {
  models: AiModel[];
  /** Model shown in the detail drawer (its row stays highlighted). */
  selectedId: string | null;
  onOpenDetail: (id: string, from: 'row' | 'menu') => void;
  onToggleActive: (model: AiModel) => void;
}

export function AiModelTable({ models, selectedId, onOpenDetail, onToggleActive }: AiModelTableProps) {
  return (
    <Table className="table-fixed" aria-label="AI 모델 목록">
      <TableHeader>
        <TableRow>
          <TableHead className="text-left">모델명</TableHead>
          <TableHead className="w-[160px]">모델 공급자</TableHead>
          <TableHead className="w-[110px]">활성화</TableHead>
          <TableHead className="w-[130px]">모델 타입</TableHead>
          <TableHead className="w-[150px]">추론 설정값</TableHead>
          <TableHead className="w-[160px]">등록일</TableHead>
          <TableHead className="w-[80px]">관리</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {models.length === 0 && (
          <TableRow>
            <TableCell colSpan={7} className="h-64 text-sm text-faint">
              등록된 모델이 없습니다.
            </TableCell>
          </TableRow>
        )}
        {models.map((model) => {
          // event.detail > 1: the second click of a double-click, often landing here after the layer
          // that received the first click (menu, dialog, drawer backdrop) has already closed.
          const open = (event: MouseEvent) => {
            event.stopPropagation();
            if (event.detail <= 1) onOpenDetail(model.id, 'row');
          };
          return (
            <TableRow
              key={model.id}
              data-state={model.id === selectedId ? 'selected' : undefined}
              onClick={open}
              className="cursor-pointer hover:bg-row-hover has-aria-expanded:bg-row-hover data-[state=selected]:bg-row-hover"
            >
              <TableCell className="text-left">
                <button
                  type="button"
                  data-model-trigger={model.id}
                  aria-haspopup="dialog"
                  onClick={open}
                  className="max-w-full truncate rounded-sm text-left text-ink outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-admin/40"
                >
                  {model.name}
                </button>
              </TableCell>
              <TableCell className="truncate">{PROVIDERS[model.provider].name}</TableCell>
              <TableCell>
                <ActiveBadge active={model.active} />
              </TableCell>
              <TableCell>
                <ModelTypeBadge type={model.type} />
              </TableCell>
              {/* Embedding models and general models without reasoning have no value. */}
              <TableCell>{model.reasoning?.value ?? '-'}</TableCell>
              <TableCell>{model.registeredAt}</TableCell>
              <TableCell>
                <ManageMenu
                  label={model.name}
                  triggerId={model.id}
                  items={[
                    { key: 'detail', label: '상세 조회', onSelect: () => onOpenDetail(model.id, 'menu') },
                    {
                      key: 'active',
                      label: model.active ? '비활성화' : '활성화',
                      onSelect: () => onToggleActive(model),
                    },
                  ]}
                />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

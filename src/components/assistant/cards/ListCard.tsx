import { useTranslation } from 'react-i18next';
import { StatusChip } from '@components/ui';
import type { SoftTone } from '@components/ui/styles';
import type { AssistantListCard } from '../assistant-types';
import { ActionButtons } from './ActionButtons';
import { CardFrame } from './CardFrame';

type BadgeTone = NonNullable<AssistantListCard['items'][number]['badge']>['tone'];

const BADGE_TONES: Record<BadgeTone, SoftTone> = {
  neutral: 'neutral',
  info: 'info',
  success: 'success',
  warning: 'warning',
  error: 'danger',
};

export function ListCard({ card }: { card: AssistantListCard }) {
  const { t } = useTranslation('assistant');
  return (
    <CardFrame title={card.title}>
      {card.items.length === 0 ? (
        <p className="text-text-muted text-[0.8125rem]">{card.empty ?? t('cards.empty')}</p>
      ) : (
        <ul className="divide-border -my-1 flex flex-col divide-y">
          {card.items.map((item) => (
            <li key={item.id} className="flex flex-col gap-2 py-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="text-text text-[0.875rem] leading-snug font-semibold break-words">
                    {item.title}
                  </p>
                  {item.subtitle && (
                    <p className="text-text-secondary text-[0.8125rem] break-words">{item.subtitle}</p>
                  )}
                  {item.meta && <p className="text-text-muted text-xs tabular-nums">{item.meta}</p>}
                </div>
                {item.badge && (
                  <StatusChip tone={BADGE_TONES[item.badge.tone]} className="mt-px">
                    {item.badge.label}
                  </StatusChip>
                )}
              </div>
              <ActionButtons buttons={item.buttons} />
            </li>
          ))}
        </ul>
      )}
    </CardFrame>
  );
}

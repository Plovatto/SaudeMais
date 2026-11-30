import { useTranslation } from 'react-i18next';
import { LuMinus, LuTrendingDown, LuTrendingUp } from 'react-icons/lu';
import { Button, IconSlot } from '@components/ui';
import { softTones } from '@components/ui/styles';
import { cx } from '@lib/cx';
import type { AssistantInsightsCard } from '../assistant-types';
import { formatPeriod } from './card-format';
import { useCardActions } from './card-context';
import { CardFrame } from './CardFrame';

const TONES = {
  positive: { icon: <LuTrendingUp />, className: softTones.success },
  negative: { icon: <LuTrendingDown />, className: softTones.danger },
  neutral: { icon: <LuMinus />, className: softTones.neutral },
};

export interface InsightListProps {
  items: AssistantInsightsCard['items'];
  askLabel?: string;
}

export function InsightList({ items, askLabel }: InsightListProps) {
  const { t } = useTranslation('assistant');
  const { run, locked } = useCardActions();
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item, index) => (
        <li key={`${item.title}-${index}`} className="flex items-start gap-3">
          <IconSlot
            className={cx(
              'rounded-field size-7 justify-center [&_svg]:size-[15px]',
              TONES[item.tone].className,
            )}
          >
            {TONES[item.tone].icon}
          </IconSlot>
          <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
            <p className="text-text text-[0.875rem] leading-snug font-semibold">{item.title}</p>
            <p className="text-text-secondary text-[0.8125rem]">{item.text}</p>
            <Button
              size="sm"
              variant="ghost"
              className="-ms-3 mt-0.5"
              disabled={locked}
              onClick={() => run({ type: 'prompt', text: item.prompt })}
            >
              {askLabel ?? t('cards.ask')}
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function InsightsCard({ card }: { card: AssistantInsightsCard }) {
  const { t } = useTranslation('assistant');
  return (
    <CardFrame
      title={t('cards.insights')}
      aside={<span className="text-text-muted text-xs">{formatPeriod(card.period)}</span>}
    >
      <InsightList items={card.items} />
    </CardFrame>
  );
}

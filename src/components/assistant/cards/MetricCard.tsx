import { useTranslation } from 'react-i18next';
import { AnimatedNumber, DeltaBadge } from '@components/ui';
import type { AssistantMetricCard } from '../assistant-types';
import { formatPeriod, formatterOf, formatValue, metricDelta } from './card-format';
import { CardFrame } from './CardFrame';

export function MetricCard({ card }: { card: AssistantMetricCard }) {
  const { t } = useTranslation('assistant');
  const delta = metricDelta(card);
  return (
    <CardFrame
      title={card.title}
      aside={<span className="text-text-muted text-xs">{formatPeriod(card.current)}</span>}
    >
      <div className="-mt-1 flex flex-col gap-1.5">
        <p className="text-text text-[1.75rem] leading-[1.15] font-[650] tracking-[-0.02em] tabular-nums">
          <AnimatedNumber value={card.value} format={formatterOf(card.format)} />
        </p>
        {(delta || card.previous) && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {delta && <DeltaBadge delta={delta} />}
            {card.previous && (
              <span className="text-text-muted text-xs">
                {t('cards.previous', {
                  value: formatValue(card.previous.value, card.format),
                  period: formatPeriod(card.previous),
                })}
              </span>
            )}
          </p>
        )}
      </div>
    </CardFrame>
  );
}

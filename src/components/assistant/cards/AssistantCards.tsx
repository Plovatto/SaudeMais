import type { AssistantCard } from '../assistant-types';
import { ActionButtons } from './ActionButtons';
import { ChartCard } from './ChartCard';
import { ConfirmCard } from './ConfirmCard';
import { InsightsCard } from './InsightsCard';
import { ListCard } from './ListCard';
import { MetricCard } from './MetricCard';
import { ResultCard } from './ResultCard';
import { TableCard } from './TableCard';

function CardView({ card }: { card: AssistantCard }) {
  switch (card.type) {
    case 'buttons':
      return <ActionButtons buttons={card.buttons} />;
    case 'confirm':
      return <ConfirmCard card={card} />;
    case 'result':
      return <ResultCard card={card} />;
    case 'list':
      return <ListCard card={card} />;
    case 'metric':
      return <MetricCard card={card} />;
    case 'chart':
      return <ChartCard card={card} />;
    case 'table':
      return <TableCard card={card} />;
    case 'insights':
      return <InsightsCard card={card} />;
  }
}

export function AssistantCards({ cards }: { cards: readonly AssistantCard[] }) {
  if (cards.length === 0) return null;
  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      {cards.map((card, index) => (
        <CardView key={card.type === 'confirm' ? card.actionId : `${card.type}-${index}`} card={card} />
      ))}
    </div>
  );
}

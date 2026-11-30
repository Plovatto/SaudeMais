import { useTranslation } from 'react-i18next';
import { Button, StatusChip } from '@components/ui';
import type { SoftTone } from '@components/ui/styles';
import type { AssistantActionState, AssistantConfirmCard } from '../assistant-types';
import { useCardActions } from './card-context';
import { CardFrame } from './CardFrame';

const STATE_TONES: Record<AssistantActionState, SoftTone> = {
  pending: 'warning',
  confirmed: 'success',
  cancelled: 'neutral',
  expired: 'neutral',
  failed: 'danger',
};

export function ConfirmCard({ card }: { card: AssistantConfirmCard }) {
  const { t } = useTranslation('assistant');
  const { resolve, resolving } = useCardActions();
  const busy = resolving?.id === card.actionId ? resolving.decision : undefined;
  const pending = card.state === 'pending';
  return (
    <CardFrame
      title={card.title}
      aside={<StatusChip tone={STATE_TONES[card.state]}>{t(`cards.state.${card.state}`)}</StatusChip>}
      className={pending ? 'border-role-soft-strong' : undefined}
    >
      {card.fields.length > 0 && (
        <dl className="bg-surface-muted rounded-field grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 px-3 py-2.5 text-[0.8125rem]">
          {card.fields.map((field, index) => (
            <div key={`${field.label}-${index}`} className="contents">
              <dt className="text-text-muted">{field.label}</dt>
              <dd className="text-text font-semibold break-words">{field.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {pending && (
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            className="flex-1"
            loading={busy === 'cancel'}
            disabled={busy === 'confirm'}
            onClick={() => resolve(card.actionId, 'cancel')}
          >
            {t('cards.cancel')}
          </Button>
          <Button
            size="sm"
            className="flex-1"
            loading={busy === 'confirm'}
            disabled={busy === 'cancel'}
            onClick={() => resolve(card.actionId, 'confirm')}
          >
            {t('cards.confirm')}
          </Button>
        </div>
      )}
    </CardFrame>
  );
}

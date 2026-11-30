import { LuCircleAlert, LuCircleCheck, LuInfo } from 'react-icons/lu';
import { IconSlot } from '@components/ui';
import { softTones } from '@components/ui/styles';
import { cx } from '@lib/cx';
import type { AssistantResultCard } from '../assistant-types';
import { ActionButtons } from './ActionButtons';
import { CardFrame } from './CardFrame';

const TONES = {
  success: { icon: <LuCircleCheck />, className: softTones.success },
  error: { icon: <LuCircleAlert />, className: softTones.danger },
  info: { icon: <LuInfo />, className: softTones.info },
};

export function ResultCard({ card }: { card: AssistantResultCard }) {
  const tone = TONES[card.tone];
  return (
    <CardFrame>
      <div className="flex items-start gap-3">
        <IconSlot
          className={cx(
            'rounded-field motion-safe:animate-pop size-8 shrink-0 justify-center [&_svg]:size-[17px]',
            tone.className,
          )}
        >
          {tone.icon}
        </IconSlot>
        <div className="flex min-w-0 flex-col gap-0.5 pt-1">
          <h3 className="text-text text-[0.875rem] leading-snug font-semibold">{card.title}</h3>
          {card.text && <p className="text-text-secondary text-[0.8125rem]">{card.text}</p>}
        </div>
      </div>
      <ActionButtons buttons={card.buttons} />
    </CardFrame>
  );
}

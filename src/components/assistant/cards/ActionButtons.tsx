import type { ReactNode } from 'react';
import { LuArrowUpRight, LuCalendarCheck, LuDownload, LuMessageCircle } from 'react-icons/lu';
import { Button } from '@components/ui';
import { cx } from '@lib/cx';
import type { AssistantAction, AssistantButton } from '../assistant-types';
import { useCardActions } from './card-context';

const ICONS: Partial<Record<AssistantAction['type'], ReactNode>> = {
  navigate: <LuArrowUpRight />,
  download: <LuDownload />,
  prompt: <LuMessageCircle />,
  'apply-period': <LuCalendarCheck />,
};

export function ActionButtons({
  buttons,
  className,
}: {
  buttons: readonly AssistantButton[] | undefined;
  className?: string;
}) {
  const { run, isBusy, locked } = useCardActions();
  if (!buttons?.length) return null;
  return (
    <div className={cx('flex flex-wrap gap-2', className)}>
      {buttons.map((button, index) => (
        <Button
          key={`${button.action.type}-${index}`}
          size="sm"
          variant={index === 0 ? 'soft' : 'secondary'}
          icon={ICONS[button.action.type]}
          loading={isBusy(button.action)}
          disabled={locked && button.action.type === 'prompt'}
          onClick={() => run(button.action)}
        >
          {button.label}
        </Button>
      ))}
    </div>
  );
}

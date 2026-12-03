import { ButtonLink, type ButtonLinkProps } from '@components/ui';
import type { ButtonVariant } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { useLandingAction, type LandingAction } from '../useLandingAction';

const variant = { signIn: 'ghost', signUp: 'primary' } as const satisfies Record<
  LandingAction,
  ButtonVariant
>;

const onBrand = {
  signIn: 'text-white can-hover:bg-white/10',
  signUp: 'bg-white text-role-deep can-hover:bg-white/90',
} satisfies Record<LandingAction, string>;

type LandingCtaProps = Omit<ButtonLinkProps, 'to' | 'children' | 'variant'> & {
  action: LandingAction;
  tone?: 'default' | 'brand';
};

export function LandingCta({ action, tone = 'default', className, ...props }: LandingCtaProps) {
  const link = useLandingAction(action);
  return (
    <ButtonLink
      variant={variant[action]}
      {...props}
      {...link}
      className={cx(tone === 'brand' && onBrand[action], className)}
    />
  );
}

const PAIR_ACTIONS = ['signUp', 'signIn'] as const satisfies readonly LandingAction[];

const pairFinish = {
  signUp: 'shadow-[0_1px_2px_rgb(0_0_0/0.12),0_12px_28px_-10px_rgb(0_0_0/0.5)]',
  signIn:
    'can-hover:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.85)] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.6)]',
} satisfies Record<LandingAction, string>;

interface LandingCtaPairProps {
  part?: string;
  className?: string;
}

export function LandingCtaPair({ part, className }: LandingCtaPairProps) {
  return (
    <div className={cx('flex w-full flex-col gap-3 sm:w-auto sm:flex-row', className)}>
      {PAIR_ACTIONS.map((action) => (
        <LandingCta
          key={action}
          action={action}
          tone="brand"
          size="lg"
          data-lp-part={part}
          className={cx('min-h-12 w-full sm:w-auto', pairFinish[action])}
        />
      ))}
    </div>
  );
}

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
  signUp:
    'shadow-[0_0_0_1px_rgb(255_255_255/0.6),0_10px_28px_-10px_rgb(33_191_194/0.7),0_0_44px_-14px_rgb(127_243_234/0.7)] can-hover:shadow-[0_0_0_1px_rgb(255_255_255/0.8),0_14px_36px_-10px_rgb(33_191_194/0.85),0_0_64px_-12px_rgb(127_243_234/0.9)]',
  signIn:
    'bg-white/[0.07] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.28),inset_0_1px_0_rgb(255_255_255/0.16)] can-hover:bg-white/[0.12] can-hover:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.5),inset_0_1px_0_rgb(255_255_255/0.2)]',
} satisfies Record<LandingAction, string>;

interface LandingCtaPairProps {
  part?: string;
  reveal?: boolean;
  className?: string;
}

export function LandingCtaPair({ part, reveal = false, className }: LandingCtaPairProps) {
  return (
    <div className={cx('flex w-full flex-col gap-3 sm:w-auto sm:flex-row', className)}>
      {PAIR_ACTIONS.map((action) => {
        const cta = (
          <LandingCta
            key={action}
            action={action}
            tone="brand"
            size="lg"
            data-lp-part={part}
            className={cx('min-h-12 w-full sm:w-auto', pairFinish[action])}
          />
        );
        return reveal ? (
          <div key={action} data-reveal className="flex w-full sm:w-auto">
            {cta}
          </div>
        ) : (
          cta
        );
      })}
    </div>
  );
}

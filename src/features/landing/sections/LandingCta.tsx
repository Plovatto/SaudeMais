import { ButtonLink, type ButtonLinkProps } from '@components/ui';
import type { ButtonVariant } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { useLandingAction, type LandingAction } from '../useLandingAction';

const variant = { signIn: 'ghost', signUp: 'primary' } as const satisfies Record<LandingAction, ButtonVariant>;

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

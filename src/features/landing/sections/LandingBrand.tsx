import { Logo } from '@components/layout/Logo';
import { SITE_NAME } from '@config/site';
import { cx } from '@lib/cx';

interface LandingBrandProps {
  className?: string;
  logoClassName?: string;
}

export function LandingBrand({ className, logoClassName }: LandingBrandProps) {
  return (
    <div className={cx('flex items-center gap-2.5 text-[1.0625rem] font-bold tracking-[-0.02em]', className)}>
      <Logo className={cx('w-8 shrink-0', logoClassName)} />
      <span>{SITE_NAME}</span>
    </div>
  );
}

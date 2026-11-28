import { Button, type ButtonProps } from '@components/ui';
import { cx } from '@lib/cx';
import { authCta } from './auth-motion';

export function AuthSubmit({ className, ...props }: Omit<ButtonProps, 'type' | 'size' | 'swap'>) {
  return (
    <Button
      type="submit"
      size="lg"
      fullWidth
      swap
      className={cx(authCta, 'data-shake:motion-safe:animate-shake', className)}
      {...props}
    />
  );
}

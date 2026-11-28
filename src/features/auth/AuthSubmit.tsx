import { useCallback, useRef } from 'react';
import { Button, type ButtonProps } from '@components/ui';
import { cx } from '@lib/cx';
import { motionAllowed } from '@lib/motion';
import { authCta } from './auth-motion';

export function useShake() {
  const ref = useRef<HTMLButtonElement>(null);
  const shake = useCallback(() => {
    const element = ref.current;
    if (!element || !motionAllowed()) return;
    element.removeAttribute('data-shake');
    void element.offsetWidth;
    element.setAttribute('data-shake', '');
  }, []);
  return [ref, shake] as const;
}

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

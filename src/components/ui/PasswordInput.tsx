import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuEye, LuEyeOff, LuLock } from 'react-icons/lu';
import { cx } from '@lib/cx';
import { IconButton } from './IconButton';
import { Input, type InputProps } from './Input';

const layer =
  'absolute inset-0 size-full transition-[opacity,transform,filter] duration-(--duration-base) ease-out';

const layerState = (active: boolean) =>
  active ? 'scale-100 rotate-0 opacity-100 blur-0' : 'scale-50 -rotate-90 opacity-0 blur-[2px]';

export function PasswordInput(props: Omit<InputProps, 'type' | 'end'>) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const shown = visible && !props.disabled;
  return (
    <Input
      icon={<LuLock />}
      autoComplete="current-password"
      placeholder={t('fields.passwordPlaceholder')}
      {...props}
      type={shown ? 'text' : 'password'}
      end={
        <IconButton
          label={t('actions.showPassword')}
          icon={
            <span className="relative block size-[1em]">
              <LuEye className={cx(layer, layerState(!shown))} />
              <LuEyeOff className={cx(layer, layerState(shown))} />
            </span>
          }
          aria-pressed={shown}
          disabled={props.disabled}
          onClick={() => setVisible((current) => !current)}
          className="aria-pressed:text-role-strong dark:aria-pressed:text-role-text pressable:scale-90 unavailable:opacity-100 transition-[color,background-color,transform] duration-(--duration-fast)"
        />
      }
    />
  );
}

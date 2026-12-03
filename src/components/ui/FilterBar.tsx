import { useTranslation } from 'react-i18next';
import { LuX } from 'react-icons/lu';
import { cx } from '@lib/cx';
import { Dropdown, type DropdownOption } from './Dropdown';
import { inlinePill } from './styles';

export interface FilterField {
  key: string;
  label: string;
  options: readonly DropdownOption[];
  value: string;
  all?: string;
  onChange: (value: string) => void;
}

export interface FilterBarProps {
  filters: readonly FilterField[];
  onClear: () => void;
  className?: string | undefined;
}

export function FilterBar({ filters, onClear, className }: FilterBarProps) {
  const { t } = useTranslation();
  const active = filters.some(({ value, all = '' }) => value !== all);
  return (
    <div
      className={cx(
        'flex shrink-0 flex-wrap items-center gap-1 max-sm:w-full max-sm:flex-nowrap max-sm:gap-2',
        className,
      )}
    >
      {filters.map(({ key, label, options, value, all = '', onChange }) => (
        <Dropdown
          key={key}
          inline
          labelHidden
          label={label}
          prefix={`${label}:`}
          placeholder={options.find((option) => option.value === all)?.label ?? label}
          options={options}
          value={value}
          active={value !== all}
          onChange={onChange}
          className="max-sm:min-w-0 max-sm:flex-1"
        />
      ))}
      {active && (
        <button
          type="button"
          aria-label={t('filterBar.clear')}
          onClick={onClear}
          className={cx(
            inlinePill(true),
            'motion-safe:animate-pop w-8 shrink-0 justify-center px-0 max-sm:w-9',
          )}
        >
          <LuX aria-hidden className="size-4" />
        </button>
      )}
    </div>
  );
}

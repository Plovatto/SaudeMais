import type { LiHTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckMark } from '@components/ui';
import { softTones } from '@components/ui/styles';
import { cx } from '@lib/cx';

export type MockMedicine = 'losartan' | 'atorvastatin';

interface MedicineRowProps extends LiHTMLAttributes<HTMLLIElement> {
  medicine: MockMedicine;
  taken?: boolean;
}

export function MedicineRow({ medicine, taken = false, className, ...rest }: MedicineRowProps) {
  const { t } = useTranslation('landing');
  return (
    <li {...rest} className={cx('flex items-center gap-2.5', className)}>
      <span
        className={cx(
          'grid size-6 shrink-0 place-items-center rounded-full',
          taken ? softTones.success : 'border-border-strong border-2',
        )}
      >
        {taken && <CheckMark className="size-3.5" />}
      </span>
      <span className="min-w-0 flex-1 text-[0.8125rem] font-semibold">
        {t(`mock.patientHome.${medicine}.name`)}{' '}
        <span className="text-text-secondary font-medium tabular-nums">
          {t(`mock.patientHome.${medicine}.dose`)}
        </span>
      </span>
      <span className="text-text-secondary text-xs tabular-nums">
        {t(`mock.patientHome.${medicine}.time`)}
      </span>
    </li>
  );
}

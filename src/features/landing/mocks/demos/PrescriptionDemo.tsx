import { useTranslation } from 'react-i18next';
import { LuBadgeCheck, LuBellRing, LuFileText } from 'react-icons/lu';
import { Swap } from '@components/ui';
import { tile } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { MedicineRow, type MockMedicine } from '../MedicineRow';
import { mockCard, mockLabel } from '../mock-styles';
import { DemoFrame } from './DemoFrame';
import { cycleSteps, useDemoFrame, type DemoProps } from './useDemoFrame';

const STEPS = cycleSteps([1400, 1600]);

const FRAME = { signed: 1, list: 2 } as const;

const MEDICINES: readonly MockMedicine[] = ['losartan', 'atorvastatin'];

const sheet = cx(mockCard, 'flex h-full flex-col gap-3 p-4');

function Prescription({ signed }: { signed: boolean }) {
  const { t } = useTranslation('landing');
  const doctor = t('mock.doctor');
  return (
    <div data-role="doctor" className={sheet}>
      <div className="flex items-center gap-2.5">
        <span className={tile}>
          <LuFileText aria-hidden />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-sm font-semibold">{t('features.prescription.card')}</span>
          <span className="text-text-secondary truncate text-xs">{doctor}</span>
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {MEDICINES.map((medicine) => (
          <li key={medicine} className="flex flex-col">
            <span className="truncate text-[0.8125rem] font-semibold">
              {t(`mock.patientHome.${medicine}.name`)}{' '}
              <span className="text-text-secondary font-medium tabular-nums">
                {t(`mock.patientHome.${medicine}.dose`)}
              </span>
            </span>
            <span className="text-text-secondary truncate text-xs tabular-nums">
              {t('features.prescription.dosage', { time: t(`mock.patientHome.${medicine}.time`) })}
            </span>
          </li>
        ))}
      </ul>
      <div className="border-border mt-auto flex h-11 items-end border-t border-dashed">
        {signed && (
          <span
            data-lp-enter="pop"
            className="text-success-text flex items-center gap-1.5 text-xs leading-tight font-semibold"
          >
            <LuBadgeCheck aria-hidden className="size-4 shrink-0" />
            {t('features.prescription.signed', { doctor })}
          </span>
        )}
      </div>
    </div>
  );
}

function MedicineList() {
  const { t } = useTranslation('landing');
  return (
    <div data-role="patient" className={sheet}>
      <div className="flex flex-col gap-0.5">
        <span className={mockLabel}>{t('mock.patientHome.medicines')}</span>
        <span className="text-text-secondary truncate text-xs">
          {t('features.prescription.from', { doctor: t('mock.doctor') })}
        </span>
      </div>
      <ul data-cascade className="flex flex-col gap-2.5">
        {MEDICINES.map((medicine) => (
          <MedicineRow key={medicine} medicine={medicine} />
        ))}
      </ul>
      <span className="text-role-text mt-auto flex items-center gap-1.5 text-xs font-semibold">
        <LuBellRing aria-hidden className="size-4 shrink-0" />
        {t('features.prescription.reminders')}
      </span>
    </div>
  );
}

export function PrescriptionDemo({ playing }: DemoProps) {
  const { frame, lap } = useDemoFrame(STEPS, playing);
  const listed = frame >= FRAME.list;
  return (
    <DemoFrame lap={lap} className="my-auto p-4">
      <div className="relative h-[13.5rem]">
        <Swap state={listed ? 'list' : 'prescription'} sequential>
          {listed ? <MedicineList /> : <Prescription signed={frame >= FRAME.signed} />}
        </Swap>
      </div>
    </DemoFrame>
  );
}

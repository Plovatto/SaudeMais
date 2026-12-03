import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar, StatusChip, SuccessCheck, Swap } from '@components/ui';
import { buttonClass } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { useCycle } from '../useCycle';
import type { DemoProps } from './demos/useDemoFrame';
import { MockNav } from './MockNav';
import { mockCard, mockLabel, mockWide } from './mock-styles';

const SIGN_STEPS = [2400, 1];

const VISITS = [
  { key: 'marina', name: 'mock.patient', type: 'return' },
  { key: 'joao', name: 'audiences.doctor.names.joao', type: 'first' },
  { key: 'ana', name: 'audiences.doctor.names.ana' },
] as const;

const SOAP = ['s', 'o', 'a', 'p'] as const;

export function DoctorAgendaMock({ playing }: DemoProps) {
  const { t } = useTranslation('landing');
  const { step } = useCycle(SIGN_STEPS, playing, { rounds: 1 });
  const signed = !playing || step > 0;
  const patient = t('mock.patient');
  return (
    <div className="bg-canvas text-text @container flex h-full flex-col">
      <div
        data-cascade
        className={cx(
          'flex min-h-0 flex-1 flex-col gap-3 px-4 pt-1 pb-3',
          mockWide.grid,
          '@min-[34rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]',
        )}
      >
        <div data-cascade className={cx(mockCard, 'flex flex-col gap-1.5 p-3')}>
          <div className="flex items-baseline justify-between gap-2 px-1">
            <span className="text-[0.9375rem] font-bold">{t('audiences.doctor.agenda')}</span>
            <span className="text-text-secondary text-xs tabular-nums">{t('audiences.doctor.date')}</span>
          </div>
          <ul data-cascade className="flex flex-col gap-0.5">
            {VISITS.map((visit, index) => (
              <li
                key={visit.key}
                className={cx(
                  'rounded-tile flex items-center gap-2.5 px-2 py-1.5',
                  index === 0 && 'bg-role-soft',
                )}
              >
                <span className="text-text-secondary w-14 shrink-0 text-xs font-semibold tabular-nums">
                  {t(`audiences.doctor.visits.${visit.key}`)}
                </span>
                <Avatar name={t(visit.name)} size="sm" />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[0.8125rem] font-semibold">{t(visit.name)}</span>
                  {'type' in visit && (
                    <span className="text-text-secondary truncate text-xs">
                      {t(`audiences.doctor.types.${visit.type}`)}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className={cx(mockCard, 'flex flex-col gap-3 p-3 @min-[34rem]:p-4')}>
          <div className={cx('items-center gap-2.5', mockWide.shown)}>
            <Avatar name={patient} role="patient" size="sm" />
            <span className="truncate text-sm font-bold">{patient}</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className={cx(mockLabel, mockWide.shown)}>{t('audiences.doctor.problems')}</span>
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[0.8125rem] font-semibold">{t('audiences.doctor.problem')}</span>
              <StatusChip tone="warning">{t('audiences.doctor.active')}</StatusChip>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className={mockLabel}>{t('audiences.doctor.note')}</span>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-1 text-xs">
              {SOAP.map((part) => (
                <Fragment key={part}>
                  <dt className="bg-role-soft text-role-text grid size-5 place-items-center rounded-[6px] font-bold">
                    {t(`audiences.doctor.soap.${part}.letter`)}
                  </dt>
                  <dd className="text-text-secondary truncate @min-[34rem]:whitespace-normal">
                    {t(`audiences.doctor.soap.${part}.text`)}
                  </dd>
                </Fragment>
              ))}
            </dl>
          </div>
          <div className="relative mt-auto h-10">
            <Swap state={signed ? 'signed' : 'sign'} sequential>
              {signed ? (
                <div className="flex h-full items-center gap-2.5">
                  <SuccessCheck label={t('audiences.doctor.signed')} className="size-8" />
                  <span className="text-sm font-semibold">{t('audiences.doctor.signed')}</span>
                </div>
              ) : (
                <span className={cx(buttonClass({ fullWidth: true }), 'h-full')}>
                  {t('audiences.doctor.sign')}
                </span>
              )}
            </Swap>
          </div>
        </div>
      </div>
      <MockNav role="doctor" layout="dock" className={mockWide.hidden} />
    </div>
  );
}

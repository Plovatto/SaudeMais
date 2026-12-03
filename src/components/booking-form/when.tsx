import { LuCalendar } from 'react-icons/lu';
import type { InfoItem } from '@components/ui';
import { whenText } from '@lib/date';
import { i18n } from '@lib/i18n';

export const whenItem = (startsAt: string): InfoItem => ({
  key: 'when',
  changeKey: startsAt,
  icon: <LuCalendar />,
  label: i18n.t('booking:shared.whenTitle'),
  value: startsAt ? (
    <span className="tabular-nums">{whenText(startsAt)}</span>
  ) : (
    <span className="text-text-muted">{i18n.t('booking:shared.chooseDayTime')}</span>
  ),
});

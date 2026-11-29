import { intlText, numberFormat } from './intl';
import { pluralWord } from './plural';

const count = numberFormat({});
const percent = numberFormat({ style: 'percent', maximumFractionDigits: 1 });

export const formatCount = (value: number) => count().format(value);

export const formatPercent = (value: number) => percent().format(value);

const measurement = numberFormat({ maximumFractionDigits: 20 });

export const formatMeasurement = (value: number) => measurement().format(value);

const oneDecimal = numberFormat({ maximumFractionDigits: 1 });

export const formatAverage = (value: number) => oneDecimal().format(value);

const score = numberFormat({ minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const formatScore = (value: number) => score().format(value);

export const formatHours = (minutes: number) =>
  intlText('units.hours', { value: oneDecimal().format(minutes / 60) });

export const formatDays = (hours: number) => {
  const days = Math.round((hours / 24) * 10) / 10;
  return intlText(pluralWord(days, 'units.day', 'units.days'), { value: oneDecimal().format(days) });
};

export const formatPressure = (systolic: number, diastolic: number) =>
  `${formatCount(systolic)}/${formatCount(diastolic)}`;

export const formatLeadTime = (hours: number) => (hours < 48 ? formatHours(hours * 60) : formatDays(hours));

export const formatPoints = (value: number) =>
  intlText('units.points', { value: oneDecimal().format(value) });

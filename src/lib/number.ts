import { numberFormat } from './intl';

const count = numberFormat({});
const percent = numberFormat({ style: 'percent', maximumFractionDigits: 1 });

export const formatCount = (value: number) => count().format(value);

export const formatPercent = (value: number) => percent().format(value);

const measurement = numberFormat({ maximumFractionDigits: 20 });

export const formatMeasurement = (value: number) => measurement().format(value);

const oneDecimal = numberFormat({ maximumFractionDigits: 1 });

export const formatAverage = (value: number) => oneDecimal().format(value);

export const formatHours = (minutes: number) => `${oneDecimal().format(minutes / 60)} h`;

export const formatDays = (hours: number) => {
  const days = Math.round((hours / 24) * 10) / 10;
  return `${oneDecimal().format(days)} ${days === 1 ? 'dia' : 'dias'}`;
};

export const formatPoints = (value: number) => `${oneDecimal().format(value)} p.p.`;

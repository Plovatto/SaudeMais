import { weekdayName } from '@lib/date';
import { liveLabels } from '@lib/live-labels';

const WEEKDAY_NUMBERS = [0, 1, 2, 3, 4, 5, 6] as const;

const weekdayList = (name: (weekday: number) => string): readonly string[] =>
  liveLabels(new Array<string>(WEEKDAY_NUMBERS.length), WEEKDAY_NUMBERS, name);

export const WEEKDAYS = weekdayList((weekday) => weekdayName(weekday));

export const WEEKDAY_SHORT_NAMES = weekdayList((weekday) =>
  weekdayName(weekday, { inline: true, bare: true }),
);

export const pluralWord = <Word extends string>(count: number, one: Word, many: Word): Word =>
  count === 1 ? one : many;

export const plural = (count: number, one: string, many: string) =>
  `${count} ${pluralWord(count, one, many)}`;

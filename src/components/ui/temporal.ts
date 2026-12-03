export type TemporalType = 'date' | 'time' | 'datetime-local';

export const isTemporal = (type: string | undefined): type is TemporalType =>
  type === 'date' || type === 'time' || type === 'datetime-local';

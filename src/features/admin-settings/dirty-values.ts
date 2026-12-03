export type DirtyFlags = Readonly<Partial<Record<string, unknown>>>;

const isDirty = (flag: unknown): boolean =>
  flag === true || (typeof flag === 'object' && flag !== null && Object.values(flag).some(isDirty));

export const changedOnly = <B extends object>(body: B, dirty: DirtyFlags): Partial<B> =>
  Object.fromEntries(Object.entries(body).filter(([key]) => isDirty(dirty[key]))) as Partial<B>;

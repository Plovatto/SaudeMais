export type DirtyFlags = Readonly<Partial<Record<string, unknown>>>;

export const isDirty = (flag: unknown): boolean =>
  flag === true || (typeof flag === 'object' && flag !== null && Object.values(flag).some(isDirty));

const dirtyOnly = <B extends object>(body: B, dirty: DirtyFlags): Partial<B> =>
  Object.fromEntries(Object.entries(body).filter(([key]) => isDirty(dirty[key]))) as Partial<B>;

export const changedOnly = <B extends { translations?: unknown }>(
  { translations, ...body }: B,
  dirty: DirtyFlags,
): Partial<B> =>
  ({ ...dirtyOnly(body, dirty), ...(translations !== undefined && { translations }) }) as Partial<B>;

const SIDE_ROW_HEIGHT = 65;
const SIDE_FLOOR_ROWS = 3;

export const SIDE_PAGE_SIZE = 3;

export const sideListFloor = (items: readonly unknown[] | undefined) =>
  items && items.length === 0 ? SIDE_FLOOR_ROWS * SIDE_ROW_HEIGHT : undefined;

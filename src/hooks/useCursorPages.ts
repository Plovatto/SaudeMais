import { useEffect, useState } from 'react';
import { usePageParam } from './usePageParam';

interface Cursors {
  key: string;
  list: (string | undefined)[];
}

const FIRST: Cursors['list'] = [undefined];

export function useCursorPages(resetKey: string) {
  const [cursors, setCursors] = useState<Cursors>({ key: resetKey, list: FIRST });
  const known = cursors.key === resetKey ? cursors.list : FIRST;
  const [requested, setPage] = usePageParam();
  const page = Math.min(requested, known.length);
  useEffect(() => {
    if (requested > page) setPage(page, { replace: true });
  }, [requested, page, setPage]);
  const settle = (nextCursor: string | null | undefined) => {
    const list = nextCursor && known.length === page ? [...known, nextCursor] : known;
    if (cursors.key !== resetKey || list !== cursors.list) setCursors({ key: resetKey, list });
    return list.length;
  };
  return { page, cursor: known[page - 1], setPage, settle };
}

import { useLocation } from 'react-router';
import { canonicalPath } from '@config/site';

export function useCanonicalPathname(): string {
  return canonicalPath(useLocation().pathname);
}

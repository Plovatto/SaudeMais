import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { capturedFragment } from '@lib/url-fragment';

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function useHashParams(): URLSearchParams {
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const [params] = useState(() =>
    hash ? new URLSearchParams(hash.slice(1)) : (capturedFragment(pathname) ?? new URLSearchParams()),
  );

  useEffect(() => {
    if (hash) void navigate({ pathname, search }, { replace: true });
  }, [hash, pathname, search, navigate]);

  return params;
}

export function tokenOf(params: URLSearchParams): string | null {
  const token = params.get('token');
  return token && TOKEN_PATTERN.test(token) ? token : null;
}

export function useHashToken(): string | null {
  return tokenOf(useHashParams());
}

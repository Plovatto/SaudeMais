import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function tokenFrom(hash: string): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, '')).get('token');
  return token && TOKEN_PATTERN.test(token) ? token : null;
}

export function useHashToken(): string | null {
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const [token] = useState(() => tokenFrom(hash));

  useEffect(() => {
    if (hash) void navigate({ pathname, search }, { replace: true });
  }, [hash, pathname, search, navigate]);

  return token;
}

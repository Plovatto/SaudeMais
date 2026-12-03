const PUSH_OPT_IN_PREFIX = 'saudemais:v1:push:';

const key = (userId: string) => `${PUSH_OPT_IN_PREFIX}${userId}`;

export function pushOptedIn(userId: string): boolean {
  try {
    return localStorage.getItem(key(userId)) === '1';
  } catch {
    return false;
  }
}

export function setPushOptIn(userId: string, optedIn: boolean): void {
  try {
    if (optedIn) localStorage.setItem(key(userId), '1');
    else localStorage.removeItem(key(userId));
  } catch {
    return;
  }
}

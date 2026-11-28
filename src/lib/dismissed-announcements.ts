const keyOf = (userId: string) => `saudemais:v1:announcements-dismissed:${userId}`;

const MAX_REMEMBERED = 50;

export function readDismissed(userId: string): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(keyOf(userId)) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function rememberDismissed(userId: string, ids: readonly string[]): void {
  try {
    localStorage.setItem(keyOf(userId), JSON.stringify(ids.slice(-MAX_REMEMBERED)));
  } catch {
    return;
  }
}

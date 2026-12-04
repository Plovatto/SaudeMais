export const SIGN_UP_KEY_STORAGE_KEY = 'saudemais:v1:sign-up-key';

export const SIGN_UP_KEY_TTL_MS = 24 * 60 * 60 * 1000;

interface StoredKey {
  key: string;
  savedAt: number;
}

function isStoredKey(value: unknown): value is StoredKey {
  return (
    typeof value === 'object' &&
    value !== null &&
    'key' in value &&
    typeof value.key === 'string' &&
    'savedAt' in value &&
    typeof value.savedAt === 'number'
  );
}

export function clearSignUpKey(): void {
  try {
    localStorage.removeItem(SIGN_UP_KEY_STORAGE_KEY);
  } catch {
    return;
  }
}

export function saveSignUpKey(key: string): void {
  try {
    localStorage.setItem(SIGN_UP_KEY_STORAGE_KEY, JSON.stringify({ key, savedAt: Date.now() }));
  } catch {
    return;
  }
}

export function readSignUpKey(): string | null {
  try {
    const raw = localStorage.getItem(SIGN_UP_KEY_STORAGE_KEY);
    if (raw === null) return null;
    const stored: unknown = JSON.parse(raw);
    if (isStoredKey(stored) && Date.now() - stored.savedAt < SIGN_UP_KEY_TTL_MS) return stored.key;
    clearSignUpKey();
    return null;
  } catch {
    clearSignUpKey();
    return null;
  }
}

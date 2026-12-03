const ON = '1';

export function readSessionFlag(key: string): boolean {
  try {
    return sessionStorage.getItem(key) === ON;
  } catch {
    return false;
  }
}

export function setSessionFlag(key: string): void {
  try {
    sessionStorage.setItem(key, ON);
  } catch {
    return;
  }
}

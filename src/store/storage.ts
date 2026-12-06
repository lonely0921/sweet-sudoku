export const STORAGE_KEYS = {
  ACTIVE_FREE: 'sweet-sudoku:v1:active-free',
  ACTIVE_DAILY: 'sweet-sudoku:v1:active-daily',
  DAILY_HISTORY: 'sweet-sudoku:v1:daily-history',
  STATS: 'sweet-sudoku:v1:stats',
  ALBUM: 'sweet-sudoku:v1:album',
  SETTINGS: 'sweet-sudoku:v1:settings',
} as const;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

let customBackend: StorageLike | null = null;

export function setStorageBackend(backend: StorageLike | null): void {
  customBackend = backend;
}

function getBackend(): StorageLike | null {
  if (customBackend) return customBackend;
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return globalThis.localStorage ?? null;
    }
  } catch {
    return null;
  }
  return null;
}

export function readStorage<T>(
  key: string,
  fallback: T,
  validate?: (value: unknown) => value is T,
): T {
  const backend = getBackend();
  if (!backend) return fallback;

  try {
    const raw = backend.getItem(key);
    if (raw === null) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (validate && !validate(parsed)) {
      return fallback;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): boolean {
  const backend = getBackend();
  if (!backend) return false;

  try {
    backend.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStorage(key: string): void {
  const backend = getBackend();
  if (!backend) return;

  try {
    backend.removeItem(key);
  } catch {
    // Ignore storage removal errors
  }
}

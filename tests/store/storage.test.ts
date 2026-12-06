import { afterEach, describe, expect, it } from 'vitest';
import {
  type StorageLike,
  readStorage,
  removeStorage,
  setStorageBackend,
  writeStorage,
} from '../../src/store/storage.ts';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe('storage', () => {
  afterEach(() => {
    setStorageBackend(null);
  });

  it('writes, reads, and removes values cleanly', () => {
    setStorageBackend(createMemoryStorage());

    expect(writeStorage('k1', { hello: 'sweet', count: 3 })).toBe(true);
    expect(readStorage('k1', { hello: '', count: 0 })).toEqual({ hello: 'sweet', count: 3 });

    removeStorage('k1');
    expect(readStorage('k1', { hello: 'default', count: 0 })).toEqual({
      hello: 'default',
      count: 0,
    });
  });

  it('returns fallback on corrupt JSON or failed schema validation', () => {
    const mem = createMemoryStorage();
    setStorageBackend(mem);

    mem.setItem('bad-json', '{not valid json');
    expect(readStorage('bad-json', { ok: true })).toEqual({ ok: true });

    writeStorage('wrong-shape', { a: 1 });
    const validator = (v: unknown): v is { name: string } =>
      typeof v === 'object' && v !== null && typeof (v as { name?: unknown }).name === 'string';
    expect(readStorage('wrong-shape', { name: 'fallback' }, validator)).toEqual({
      name: 'fallback',
    });
  });

  it('handles storage write errors gracefully', () => {
    setStorageBackend({
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {},
    });

    expect(writeStorage('k', { a: 1 })).toBe(false);
  });
});

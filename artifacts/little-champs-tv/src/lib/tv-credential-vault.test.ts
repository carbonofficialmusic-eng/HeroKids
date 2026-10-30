import { webcrypto } from 'node:crypto';
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TvCredentialStorageError, TvCredentialVault } from './tv-credential-vault';

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() { return items.size; },
    clear: () => items.clear(),
    getItem: key => items.get(key) ?? null,
    key: index => Array.from(items.keys())[index] ?? null,
    removeItem: key => { items.delete(key); },
    setItem: (key, value) => { items.set(key, String(value)); },
  };
}
function environment() {
  return {
    crypto: webcrypto as unknown as Crypto,
    indexedDB: new IDBFactory(),
    localStorage: memoryStorage(),
    sessionStorage: memoryStorage(),
  };
}
async function database(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open('little-champs-tv-vault', 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function raw(env: ReturnType<typeof environment>, store: string, id: string): Promise<any> {
  const db = await database(env.indexedDB);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const request = tx.objectStore(store).get(id);
    tx.oncomplete = () => { db.close(); resolve(request.result); };
    tx.onabort = () => reject(tx.error);
  });
}
afterEach(() => vi.restoreAllMocks());

describe('encrypted TV credentials', () => {
  it('migrates both existing tokens and the pairing secret, then restores them after restart', async () => {
    const env = environment();
    env.localStorage.setItem('little-champs-tv-token', 'synthetic-family-token');
    env.localStorage.setItem('little-champs-tv-device-token', 'synthetic-child-token');
    env.sessionStorage.setItem('little-champs-tv-pair-pending', '{"secret":"synthetic-pair-secret"}');
    const vault = new TvCredentialVault(env);
    await vault.initialize();
    expect(env.localStorage.length).toBe(0);
    expect(env.sessionStorage.length).toBe(0);
    const restarted = new TvCredentialVault(env);
    await restarted.initialize();
    expect(restarted.get('tv')).toBe('synthetic-family-token');
    expect(restarted.get('device')).toBe('synthetic-child-token');
    expect(restarted.get('pair')).toContain('synthetic-pair-secret');
    const record = await raw(env, 'credentials', 'tv');
    expect(record.version).toBe(1);
    expect(new TextDecoder().decode(record.ciphertext)).not.toContain('synthetic-family-token');
    const key = await raw(env, 'keys', 'installation');
    expect(key.extractable).toBe(false);
    await expect(env.crypto.subtle.exportKey('raw', key)).rejects.toThrow();
  });

  it('generates different installation keys and a fresh IV for each write', async () => {
    const env = environment();
    const vault = new TvCredentialVault(env);
    await vault.set('tv', 'synthetic-token');
    const first = await raw(env, 'credentials', 'tv');
    await vault.set('tv', 'synthetic-token');
    const second = await raw(env, 'credentials', 'tv');
    expect(new Uint8Array(second.iv)).not.toEqual(new Uint8Array(first.iv));
    expect(new Uint8Array(second.ciphertext)).not.toEqual(new Uint8Array(first.ciphertext));
    const otherEnv = environment();
    await new TvCredentialVault(otherEnv).set('tv', 'synthetic-token');
    const otherKey = await raw(otherEnv, 'keys', 'installation');
    await expect(env.crypto.subtle.decrypt({
      name: 'AES-GCM', iv: first.iv,
      additionalData: new TextEncoder().encode('little-champs-tv:tv:v1'),
    }, otherKey, first.ciphertext)).rejects.toThrow();
  });

  it('does not erase the old token or fall back to plaintext when migration cannot persist', async () => {
    const env = environment();
    env.localStorage.setItem('little-champs-tv-token', 'synthetic-legacy-token');
    const put = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, ...args) {
      if (this.name === 'credentials') throw new DOMException('Storage full', 'QuotaExceededError');
      return put.apply(this, args);
    });
    const vault = new TvCredentialVault(env);
    await expect(vault.initialize()).rejects.toBeInstanceOf(TvCredentialStorageError);
    expect(env.localStorage.getItem('little-champs-tv-token')).toBe('synthetic-legacy-token');
    expect(vault.get('tv')).toBeNull();
    vi.restoreAllMocks();
    await vault.initialize();
    expect(vault.get('tv')).toBe('synthetic-legacy-token');
    expect(env.localStorage.length).toBe(0);
  });

  it('fails explicitly when WebCrypto is unsupported and leaves the old credential intact', async () => {
    const env = environment();
    env.localStorage.setItem('little-champs-tv-token', 'synthetic-legacy-token');
    const vault = new TvCredentialVault({ ...env, crypto: {} as Crypto });
    await expect(vault.initialize()).rejects.toBeInstanceOf(TvCredentialStorageError);
    expect(env.localStorage.length).toBe(1);
    expect(vault.get('tv')).toBeNull();
  });

  it('detects modified ciphertext without replacing it or restoring a plaintext fallback', async () => {
    const env = environment();
    await new TvCredentialVault(env).set('tv', 'synthetic-current-token');
    const record = await raw(env, 'credentials', 'tv');
    new Uint8Array(record.ciphertext)[0] ^= 1;
    const db = await database(env.indexedDB);
    await new Promise<void>(resolve => {
      const tx = db.transaction('credentials', 'readwrite');
      tx.objectStore('credentials').put(record, 'tv');
      tx.oncomplete = () => { db.close(); resolve(); };
    });
    env.localStorage.setItem('little-champs-tv-token', 'synthetic-stale-token');
    const restarted = new TvCredentialVault(env);
    await expect(restarted.initialize()).rejects.toBeInstanceOf(TvCredentialStorageError);
    expect(restarted.get('tv')).toBeNull();
    expect(env.localStorage.getItem('little-champs-tv-token')).toBe('synthetic-stale-token');
  });

  it('removes all credentials on logout without removing the reusable installation key', async () => {
    const env = environment();
    const vault = new TvCredentialVault(env);
    await vault.set('tv', 'synthetic-token');
    await vault.set('device', 'synthetic-child');
    await vault.set('pair', 'synthetic-pair');
    await vault.remove('tv', 'device', 'pair');
    const restarted = new TvCredentialVault(env);
    await restarted.initialize();
    for (const slot of ['tv', 'device', 'pair'] as const) {
      expect(restarted.get(slot)).toBeNull();
      expect(await raw(env, 'credentials', slot)).toBeUndefined();
    }
    expect(await raw(env, 'keys', 'installation')).toBeDefined();
  });

  it('does not replace a missing key when encrypted credentials already exist', async () => {
    const env = environment();
    await new TvCredentialVault(env).set('tv', 'synthetic-token');
    const db = await database(env.indexedDB);
    await new Promise<void>(resolve => {
      const tx = db.transaction('keys', 'readwrite');
      tx.objectStore('keys').delete('installation');
      tx.oncomplete = () => { db.close(); resolve(); };
    });
    await expect(new TvCredentialVault(env).initialize()).rejects.toBeInstanceOf(TvCredentialStorageError);
    expect(await raw(env, 'keys', 'installation')).toBeUndefined();
    expect(await raw(env, 'credentials', 'tv')).toBeDefined();
  });

  it('never overwrites the installation key when two windows initialize together', async () => {
    const env = environment();
    const first = new TvCredentialVault(env);
    const second = new TvCredentialVault(env);
    await Promise.all([first.initialize(), second.initialize()]);
    await first.set('tv', 'synthetic-token');
    const restarted = new TvCredentialVault(env);
    await restarted.initialize();
    expect(restarted.get('tv')).toBe('synthetic-token');
  });
});

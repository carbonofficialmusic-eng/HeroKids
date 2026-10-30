/**
 * Software encryption for webOS 5 / Chromium 68, not hardware-backed storage.
 * The AES key is generated per installation and persisted as a non-exportable
 * CryptoKey in IndexedDB. Neither tokens nor raw key bytes go into Web Storage.
 */
export type CredentialSlot = 'tv' | 'device' | 'pair';
interface EncryptedRecord { version: 1; iv: ArrayBuffer; ciphertext: ArrayBuffer }
interface Environment {
  crypto: Crypto;
  indexedDB: IDBFactory;
  localStorage: Storage;
  sessionStorage: Storage;
}
const DB_NAME = 'little-champs-tv-vault';
const KEY_ID = 'installation';
const LEGACY_KEYS: Record<CredentialSlot, string> = {
  tv: 'little-champs-tv-token',
  device: 'little-champs-tv-device-token',
  pair: 'little-champs-tv-pair-pending',
};
const SLOTS: CredentialSlot[] = ['tv', 'device', 'pair'];

export class TvCredentialStorageError extends Error {
  constructor() {
    super('Die verschlüsselte TV-Anmeldung konnte nicht geladen oder gespeichert werden. Bitte erneut versuchen. Es wird nicht auf unverschlüsselte Speicherung zurückgegriffen.');
    this.name = 'TvCredentialStorageError';
  }
}

function openDatabase(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const request = factory.open(DB_NAME, 1);
    const timeout = setTimeout(() => fail(), 8000);
    const fail = () => {
      settled = true;
      clearTimeout(timeout);
      reject(new TvCredentialStorageError());
    };
    request.onupgradeneeded = () => {
      request.result.createObjectStore('keys');
      request.result.createObjectStore('credentials');
    };
    request.onerror = fail;
    request.onblocked = fail;
    request.onsuccess = () => {
      if (settled) { request.result.close(); return; }
      settled = true;
      clearTimeout(timeout);
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

function read<T>(db: IDBDatabase, store: string, id: string): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const request = tx.objectStore(store).get(id);
    tx.oncomplete = () => resolve(request.result as T | undefined);
    tx.onerror = tx.onabort = () => reject(new TvCredentialStorageError());
  });
}

function write(db: IDBDatabase, store: string, id: string, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(value, id);
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(new TvCredentialStorageError());
  });
}

function createKeyIfAbsent(db: IDBDatabase, value: CryptoKey): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('keys', 'readwrite');
    // A second window must not overwrite the first window's installation key.
    tx.objectStore('keys').add(value, KEY_ID);
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(new TvCredentialStorageError());
  });
}

export class TvCredentialVault {
  private db?: IDBDatabase;
  private key?: CryptoKey;
  private initializing?: Promise<void>;
  private initialized = false;
  private values = new Map<CredentialSlot, string>();
  private pending: Promise<unknown> = Promise.resolve();

  constructor(private readonly env: Environment) {}

  /** Synchronous access is only used after the startup gate has hydrated us. */
  get(slot: CredentialSlot): string | null { return this.values.get(slot) ?? null; }

  initialize(): Promise<void> {
    if (this.initialized) return Promise.resolve();
    if (!this.initializing) {
      this.initializing = this.load().catch(() => {
        this.db?.close();
        this.db = undefined;
        this.key = undefined;
        this.values.clear();
        this.initializing = undefined;
        throw new TvCredentialStorageError();
      });
    }
    return this.initializing;
  }

  private legacyStore(slot: CredentialSlot): Storage {
    return slot === 'pair' ? this.env.sessionStorage : this.env.localStorage;
  }

  private eraseLegacy(slot: CredentialSlot): void {
    const storage = this.legacyStore(slot);
    storage.removeItem(LEGACY_KEYS[slot]);
    if (storage.getItem(LEGACY_KEYS[slot]) !== null) throw new TvCredentialStorageError();
  }

  private async load(): Promise<void> {
    if (!this.env.crypto?.subtle || !this.env.indexedDB) throw new TvCredentialStorageError();
    this.db = await openDatabase(this.env.indexedDB);
    const records = await Promise.all(SLOTS.map(slot => read<EncryptedRecord>(this.db!, 'credentials', slot)));
    let key = await read<CryptoKey>(this.db, 'keys', KEY_ID);
    if (!key) {
      // Never replace a missing key for existing ciphertext with a new key.
      if (records.some(Boolean)) throw new TvCredentialStorageError();
      const generated = await this.env.crypto.subtle.generateKey(
        { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
      );
      try { await createKeyIfAbsent(this.db, generated); }
      catch {
        // A concurrent initializer may have won the add-only transaction.
        if (!await read<CryptoKey>(this.db, 'keys', KEY_ID)) throw new TvCredentialStorageError();
      }
      key = await read<CryptoKey>(this.db, 'keys', KEY_ID);
    }
    if (!key || key.extractable || key.type !== 'secret' || key.algorithm.name !== 'AES-GCM') {
      throw new TvCredentialStorageError();
    }
    this.key = key;
    // Prove the persisted CryptoKey is usable, including on an unpaired TV.
    const probe = await this.encrypt('tv', 'storage-capability-check');
    if (await this.decrypt('tv', probe) !== 'storage-capability-check') throw new TvCredentialStorageError();

    for (let index = 0; index < SLOTS.length; index++) {
      const slot = SLOTS[index];
      const encrypted = records[index];
      if (encrypted) {
        this.values.set(slot, await this.decrypt(slot, encrypted));
        this.eraseLegacy(slot);
        continue;
      }
      const legacy = this.legacyStore(slot).getItem(LEGACY_KEYS[slot]);
      if (legacy !== null) {
        if (legacy === '') { this.eraseLegacy(slot); continue; }
        // Only erase the old credential after committed ciphertext has been
        // read back and successfully decrypted.
        await this.persist(slot, legacy);
      }
    }
    this.initialized = true;
  }

  private async encrypt(slot: CredentialSlot, value: string): Promise<EncryptedRecord> {
    const iv = new Uint8Array(12);
    this.env.crypto.getRandomValues(iv);
    const ciphertext = await this.env.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(`little-champs-tv:${slot}:v1`) },
      this.key!, new TextEncoder().encode(value),
    );
    return { version: 1, iv: iv.buffer, ciphertext };
  }

  private async decrypt(slot: CredentialSlot, record: EncryptedRecord): Promise<string> {
    if (record.version !== 1 || !(record.iv instanceof ArrayBuffer) || record.iv.byteLength !== 12 ||
        !(record.ciphertext instanceof ArrayBuffer)) throw new TvCredentialStorageError();
    const clear = await this.env.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: record.iv, additionalData: new TextEncoder().encode(`little-champs-tv:${slot}:v1`) },
      this.key!, record.ciphertext,
    );
    const value = new TextDecoder().decode(clear);
    if (!value) throw new TvCredentialStorageError();
    return value;
  }

  private async persist(slot: CredentialSlot, value: string): Promise<void> {
    const encrypted = await this.encrypt(slot, value);
    await write(this.db!, 'credentials', slot, encrypted);
    const saved = await read<EncryptedRecord>(this.db!, 'credentials', slot);
    if (!saved || await this.decrypt(slot, saved) !== value) throw new TvCredentialStorageError();
    this.eraseLegacy(slot);
    this.values.set(slot, value);
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.pending.then(operation);
    this.pending = result.catch(() => {});
    return result.catch(() => { throw new TvCredentialStorageError(); });
  }

  async set(slot: CredentialSlot, value: string): Promise<void> {
    await this.initialize();
    if (!value) throw new TvCredentialStorageError();
    return this.enqueue(() => this.persist(slot, value));
  }

  async remove(...slots: CredentialSlot[]): Promise<void> {
    await this.initialize();
    return this.enqueue(async () => {
      await new Promise<void>((resolve, reject) => {
        const tx = this.db!.transaction('credentials', 'readwrite');
        for (const slot of slots) tx.objectStore('credentials').delete(slot);
        tx.oncomplete = () => resolve();
        tx.onerror = tx.onabort = () => reject(new TvCredentialStorageError());
      });
      for (const slot of slots) {
        this.eraseLegacy(slot);
        this.values.delete(slot);
      }
    });
  }
}

let instance: TvCredentialVault | undefined;
export function tvCredentialVault(): TvCredentialVault {
  // Lazy: importing this module never touches browser storage or credentials.
  return instance ??= new TvCredentialVault({
    crypto: window.crypto, indexedDB: window.indexedDB,
    localStorage: window.localStorage, sessionStorage: window.sessionStorage,
  });
}

// Temporary trial: can a phone keep a whole site's photos and recordings?
// The files are made of invented bytes, computed from their number, so they
// can be checked later without keeping a copy. Nothing leaves the device.

const MB = 1024 * 1024;
const DB_NAME = 'storage-trial';

// Photos are as heavy as unreduced phone photos, recordings last about a minute.
export const PHOTOS = 60;
export const RECORDINGS = 20;
const PHOTO_BYTES = 4 * MB;
const RECORDING_BYTES = 1 * MB;
export const TOTAL = PHOTOS + RECORDINGS;
export const TOTAL_MB = (PHOTOS * PHOTO_BYTES + RECORDINGS * RECORDING_BYTES) / MB;

export type Run = { savedAt: Date; seconds: number };
export type Report = { photos: number; recordings: number; run: Run | undefined };
type Progress = (done: number) => void;

const isPhoto = (n: number) => n < PHOTOS;

function invent(n: number): Uint32Array<ArrayBuffer> {
  const words = new Uint32Array((isPhoto(n) ? PHOTO_BYTES : RECORDING_BYTES) / 4);
  let x = n + 1;
  for (let i = 0; i < words.length; i += 1) {
    // xorshift32: varied enough not to be compressed by the browser.
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    words[i] = x;
  }
  return words;
}

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function open(): Promise<IDBDatabase> {
  const request = indexedDB.open(DB_NAME, 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore('files');
    request.result.createObjectStore('run');
  };
  return result(request);
}

// Resolves once the data is written, not only accepted.
async function put(db: IDBDatabase, store: 'files' | 'run', key: number, value: Blob | Run): Promise<void> {
  const change = db.transaction(store, 'readwrite', { durability: 'strict' });
  const written = new Promise<void>((resolve, reject) => {
    change.oncomplete = () => resolve();
    change.onabort = () => reject(change.error);
  });
  change.objectStore(store).put(value, key);
  await written;
}

export async function save(progress: Progress): Promise<void> {
  await clear();
  const db = await open();
  try {
    const start = performance.now();
    for (let n = 0; n < TOTAL; n += 1) {
      await put(db, 'files', n, new Blob([invent(n)]));
      progress(n + 1);
    }
    const seconds = Math.round((performance.now() - start) / 1000);
    await put(db, 'run', 0, { savedAt: new Date(), seconds });
  } finally {
    db.close();
  }
}

async function isIntact(db: IDBDatabase, n: number): Promise<boolean> {
  const stored: unknown = await result(db.transaction('files').objectStore('files').get(n));
  const expected = invent(n);
  if (!(stored instanceof Blob) || stored.size !== expected.byteLength) return false;
  // A file that is listed but can no longer be read counts as lost.
  const found = await stored.arrayBuffer().catch(() => undefined);
  if (!found) return false;
  const words = new Uint32Array(found);
  return expected.every((word, i) => word === words[i]);
}

// Undefined when no trial was started on this device.
export async function check(progress: Progress): Promise<Report | undefined> {
  const db = await open();
  try {
    const count = await result(db.transaction('files').objectStore('files').count());
    const run: Run | undefined = await result(db.transaction('run').objectStore('run').get(0));
    if (count === 0 && !run) return undefined;
    const report: Report = { photos: 0, recordings: 0, run };
    for (let n = 0; n < TOTAL; n += 1) {
      if (await isIntact(db, n)) report[isPhoto(n) ? 'photos' : 'recordings'] += 1;
      progress(n + 1);
    }
    return report;
  } finally {
    db.close();
  }
}

export async function clear(): Promise<void> {
  await result(indexedDB.deleteDatabase(DB_NAME));
}

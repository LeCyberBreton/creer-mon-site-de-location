// What the owner enters, kept on this device only. Nothing is sent.
export type Project = { commune: string };

export const EMPTY: Project = { commune: '' };

const DB_NAME = 'sitoloc';
const STORE = 'project';
const KEY = 'current';

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// One connection, kept open: an answer is handed to the browser at once, even
// if the page closes just after.
let connection: Promise<IDBDatabase> | undefined;

function connect(): Promise<IDBDatabase> {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const opening = indexedDB.open(DB_NAME, 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore(STORE);
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      // Lets another tab with a newer version change the storage.
      db.onversionchange = () => {
        db.close();
        connection = undefined;
      };
      db.onclose = () => (connection = undefined);
      resolve(db);
    };
  });
  // The next call tries again.
  connection.catch(() => (connection = undefined));
  return connection;
}

export async function load(): Promise<Project> {
  const db = await connect();
  const stored: unknown = await result(db.transaction(STORE).objectStore(STORE).get(KEY));
  return { ...EMPTY, ...(stored as Partial<Project> | undefined) };
}

// The browser runs these changes in the order in which they are asked.
export async function save(project: Project): Promise<void> {
  const db = await connect();
  const change = db.transaction(STORE, 'readwrite', { durability: 'strict' });
  // Resolves once the data is written, not only accepted.
  const written = new Promise<void>((resolve, reject) => {
    change.oncomplete = () => resolve();
    change.onabort = () => reject(change.error);
  });
  change.objectStore(STORE).put(project, KEY);
  change.commit();
  await written;
}

// Asks the browser not to erase the data by itself when space runs low.
export async function protect(): Promise<void> {
  await navigator.storage?.persist?.();
}

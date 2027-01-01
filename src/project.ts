import { type Photo, type Photos, type Slot, VIEWS } from './photos';
import type { Voice } from './voice';
import type { LastTime } from './last-time';

// What the owner enters, kept on this device only. Nothing is sent.
// Answers are kept as they are written, so none is lost while it is typed.
// "cover" is the photo that opens the site.
// The last seven are the look of the site: see "styles.ts" and "arrivals.ts".
export type Project = {
  commune: string;
  name: string;
  guests: string;
  welcome: string;
  cover: string;
  place: string;
  character: string;
  stays: string;
  design: string;
  settings: string;
  arrival: string;
  mood: string;
};

export const EMPTY: Project = {
  commune: '',
  name: '',
  guests: '',
  welcome: '',
  cover: '',
  place: '',
  character: '',
  stays: '',
  design: '',
  settings: '',
  arrival: '',
  mood: '',
};

export const LIMITS: Record<keyof Project, number> = {
  commune: 100,
  name: 100,
  guests: 100,
  welcome: 1500,
  cover: 100,
  place: 100,
  character: 100,
  stays: 100,
  design: 100,
  settings: 100,
  arrival: 100,
  mood: 100,
};

export type Content = { project: Project; photos: Photos; voice: Voice | undefined };

// A project kept by an older version has fewer answers.
export const complete = (project: Partial<Project> | undefined): Project => ({ ...EMPTY, ...project });

export function same(a: Project, b: Partial<Project> | undefined): boolean {
  const other = complete(b);
  return (Object.keys(EMPTY) as (keyof Project)[]).every((key) => a[key] === other[key]);
}

const DB_NAME = 'rental-site';
const STORE = 'project';
const PROJECT = 'current';
const BACKUP = 'backup';
const VOICE = 'voice';
const LAST_TIME = 'last-time';

// The key stays on this device, like the project it protects elsewhere.
// "last" tells when the file was made, and what the project was then ("photos"
// names the photos and the voice).
export type BackupState = { key: string; noted: boolean; last?: { at: Date; project: Project; photos?: string } };

// Each photo has its own place, so that typing a letter does not write them all.
const placeOf = (slot: Slot) => `photo-${slot}`;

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

async function read(key: string): Promise<unknown> {
  const db = await connect();
  return result<unknown>(db.transaction(STORE).objectStore(STORE).get(key));
}

// A copy of the last answers, kept until the database has written them. The
// browser takes it at once, while the database needs a moment that it may not
// get when the page closes just after a letter.
const ASIDE = 'unsaved-answers';

function readAside(): string | null {
  try {
    return localStorage.getItem(ASIDE);
  } catch {
    return null;
  }
}

function setAside(answers: string | null): void {
  try {
    if (answers === null) localStorage.removeItem(ASIDE);
    else localStorage.setItem(ASIDE, answers);
  } catch {
    // The database alone keeps the answers.
  }
}

// The browser runs these changes in the order in which they are asked.
// Nothing in place of a value erases it.
async function write(values: Record<string, Project | BackupState | Photo | Voice | LastTime | undefined>): Promise<void> {
  const aside = readAside();
  const db = await connect();
  const change = db.transaction(STORE, 'readwrite', { durability: 'strict' });
  // Resolves once the data is written, not only accepted.
  const written = new Promise<void>((resolve, reject) => {
    change.oncomplete = () => resolve();
    change.onabort = () => reject(change.error);
  });
  const store = change.objectStore(STORE);
  for (const [key, value] of Object.entries(values)) {
    if (value) store.put(value, key);
    else store.delete(key);
  }
  change.commit();
  await written;
  // A later answer may be waiting for its own turn.
  if (PROJECT in values && readAside() === aside) setAside(null);
}

export async function load(): Promise<Project> {
  const stored = (await read(PROJECT)) as Partial<Project> | undefined;
  const aside = readAside();
  if (!aside) return complete(stored);
  // The page closed before these answers were written: they are the latest.
  let project: Project;
  try {
    project = complete(JSON.parse(aside) as Partial<Project>);
  } catch {
    return complete(stored);
  }
  write({ [PROJECT]: project }).catch(() => {
    // The copy stays for the next time.
  });
  return project;
}

export function save(project: Project): Promise<void> {
  setAside(JSON.stringify(project));
  return write({ [PROJECT]: project });
}

export const loadBackupState = async () => (await read(BACKUP)) as BackupState | undefined;

export const saveBackupState = (state: BackupState) => write({ [BACKUP]: state });

export async function loadPhotos(): Promise<Photos> {
  const photos: Photos = {};
  for (const { slot } of VIEWS) {
    const photo = (await read(placeOf(slot))) as Photo | undefined;
    if (photo) photos[slot] = photo;
  }
  return photos;
}

export const savePhoto = (slot: Slot, photo: Photo | undefined) => write({ [placeOf(slot)]: photo });

export const loadVoice = async () => (await read(VOICE)) as Voice | undefined;

export const saveVoice = (voice: Voice | undefined) => write({ [VOICE]: voice });

export const loadLastTime = async () => (await read(LAST_TIME)) as LastTime | undefined;

export const saveLastTime = (last: LastTime) => write({ [LAST_TIME]: last });

// Everything changes, or nothing does. What was done before was for another project.
export const replaceAll = ({ project, photos, voice }: Content, state: BackupState) =>
  write({
    ...Object.fromEntries(VIEWS.map(({ slot }) => [placeOf(slot), photos[slot]])),
    [VOICE]: voice,
    [PROJECT]: project,
    [BACKUP]: state,
    [LAST_TIME]: undefined,
  });

// Asks the browser not to erase the data by itself when space runs low.
export async function protect(): Promise<void> {
  await navigator.storage?.persist?.();
}

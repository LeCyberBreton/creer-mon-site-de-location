// An encrypted copy of the project, in one file that the owner keeps. The key is
// made on the device, written on paper by the owner, and never sent.
//
// File: 8 bytes of name and version, 16 of salt, 12 of nonce, then the content
// encrypted with AES-256-GCM. The first 36 bytes are authenticated too.
// Content: 4 bytes for the length of the project, the project (JSON), then the
// photos one after the other, then the voice. Versions 1 and 2 hold only the
// project, version 3 has no voice, version 4 no style, version 5 neither
// settings nor main photo, version 6 no arrival, and version 7 no description.
import { type Photo, type Photos, VIEWS } from './photos';
import { type Content, EMPTY, LIMITS, type Project } from './project';
import { onlyKnownStyles } from './styles';
import { isSound, type Voice } from './voice';

// The first name of the application: kept, so that every backup still opens.
const NAME = new TextEncoder().encode('SITOLOC');
// Goes up when an older application would lose something. All earlier ones open.
const VERSION = 8;
const SALT = 8;
const NONCE = 24;
const CONTENT = 36;
// Far above what a project weighs today: refuses a wrong file at once.
export const MAX_BYTES = 30 * 1024 * 1024;
const LENGTH = 4;

export type Problem = 'not-a-backup' | 'newer' | 'mistyped-key' | 'not-opened' | 'invalid';

export class BackupError extends Error {
  readonly problem: Problem;
  constructor(problem: Problem) {
    super(problem);
    this.problem = problem;
  }
}

// "ignored": the look of the site was not known here, and became neutral.
export type Opened = { content: Content; savedAt: Date; ignored: boolean };

// No I, L, O or U: they are easy to confuse on paper.
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const KEY_LENGTH = 24;

// The last letter depends on the others, to tell a typing mistake from a wrong key.
function checkLetter(letters: string): string {
  const sum = [...letters].reduce((total, c, i) => total + LETTERS.indexOf(c) * (2 * i + 1), 0);
  return LETTERS[sum % 32] ?? '';
}

// 23 random letters among 32: 115 bits, out of reach of any guess.
export function createKey(): string {
  const random = crypto.getRandomValues(new Uint8Array(KEY_LENGTH - 1));
  const letters = [...random].map((n) => LETTERS[n % 32]).join('');
  return letters + checkLetter(letters);
}

export function showKey(key: string): string {
  return key.match(/.{4}/g)?.join(' ') ?? '';
}

export function readKey(typed: string): string {
  const key = typed
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replaceAll('O', '0')
    .replace(/[IL]/g, '1');
  const valid = key.length === KEY_LENGTH && [...key].every((c) => LETTERS.includes(c));
  if (!valid || checkLetter(key.slice(0, -1)) !== key.at(-1)) throw new BackupError('mistyped-key');
  return key;
}

// The key is already random, so it needs no slow derivation like a password does.
async function cipherKey(key: string, salt: BufferSource, use: KeyUsage): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', encoder.encode(key), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt, info: encoder.encode('sitoloc backup') },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    [use],
  );
}

function pack({ project, photos, voice }: Content, savedAt: Date): Uint8Array<ArrayBuffer> {
  const kept = VIEWS.flatMap(({ slot }) => {
    const photo = photos[slot];
    return photo ? [{ slot, ...photo }] : [];
  });
  const list = kept.map(({ bytes, ...photo }) => ({ ...photo, size: bytes.byteLength }));
  const sound = voice && { id: voice.id, type: voice.type, seconds: voice.seconds, size: voice.bytes.byteLength };
  const text = new TextEncoder().encode(
    JSON.stringify({ savedAt: savedAt.toISOString(), project, photos: list, voice: sound }),
  );
  const files = [...kept, ...(voice ? [voice] : [])];
  const parts = [text, ...files.map(({ bytes }) => new Uint8Array(bytes))];
  const content = new Uint8Array(LENGTH + parts.reduce((total, { length }) => total + length, 0));
  new DataView(content.buffer).setUint32(0, text.length);
  let at = LENGTH;
  for (const part of parts) {
    content.set(part, at);
    at += part.length;
  }
  return content;
}

export async function createBackup(
  content: Content,
  key: string,
  savedAt: Date,
): Promise<Uint8Array<ArrayBuffer>> {
  const head = crypto.getRandomValues(new Uint8Array(CONTENT));
  head.set(NAME);
  head[NAME.length] = VERSION;
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: head.subarray(NONCE, CONTENT), additionalData: head },
    await cipherKey(key, head.subarray(SALT, NONCE), 'encrypt'),
    pack(content, savedAt),
  );
  const file = new Uint8Array(CONTENT + encrypted.byteLength);
  file.set(head);
  file.set(new Uint8Array(encrypted), CONTENT);
  return file;
}

// Reads only the beginning, to refuse a wrong file before asking for the key.
export function checkFile(file: Uint8Array): void {
  const named = NAME.every((byte, i) => file[i] === byte);
  if (!named || file.length <= CONTENT || file.length > MAX_BYTES) throw new BackupError('not-a-backup');
  if ((file[NAME.length] ?? 0) > VERSION) throw new BackupError('newer');
}

const isSize = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0;

const isId = (id: unknown): id is string => typeof id === 'string' && id.length <= 50;

function unpackFiles(list: unknown, sound: unknown, bytes: ArrayBuffer): { photos: Photos; voice: Voice | undefined } {
  if (!Array.isArray(list)) throw new BackupError('invalid');
  const photos: Photos = {};
  let at = 0;
  for (const item of list) {
    const { slot, id, width, height, size } = (item ?? {}) as Record<string, unknown>;
    const view = VIEWS.find((v) => v.slot === slot);
    if (!view || !isId(id) || !isSize(width) || !isSize(height) || !isSize(size)) {
      throw new BackupError('invalid');
    }
    const photo: Photo = { id, width, height, bytes: bytes.slice(at, at + size) };
    at += size;
    // Every JPEG file starts with these bytes.
    const [a, b, c] = new Uint8Array(photo.bytes);
    if (a !== 0xff || b !== 0xd8 || c !== 0xff) throw new BackupError('invalid');
    photos[view.slot] = photo;
  }
  let voice: Voice | undefined;
  if (sound) {
    const { id, type, seconds, size } = sound as Record<string, unknown>;
    if (!isId(id) || typeof type !== 'string' || !isSize(seconds) || !isSize(size)) throw new BackupError('invalid');
    voice = { id, type, seconds, bytes: bytes.slice(at, at + size) };
    at += size;
    if (!isSound(type, voice.bytes)) throw new BackupError('invalid');
  }
  if (at !== bytes.byteLength) throw new BackupError('invalid');
  return { photos, voice };
}

// Nothing from the file is trusted: each value is checked and copied by hand.
function parse(version: number, content: ArrayBuffer): Opened {
  const onlyProject = version < 3;
  if (!onlyProject && content.byteLength < LENGTH) throw new BackupError('invalid');
  const start = onlyProject ? 0 : LENGTH;
  const end = onlyProject ? content.byteLength : LENGTH + new DataView(content).getUint32(0);
  let data: unknown;
  try {
    data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(content.slice(start, end)));
  } catch {
    throw new BackupError('invalid');
  }
  const { savedAt, project, photos, voice } = (data ?? {}) as {
    savedAt?: unknown;
    project?: Record<string, unknown> | null;
    photos?: unknown;
    voice?: unknown;
  };
  const date = new Date(typeof savedAt === 'string' ? savedAt : NaN);
  if (typeof project?.commune !== 'string' || Number.isNaN(date.getTime())) throw new BackupError('invalid');
  const found = { ...EMPTY };
  for (const key of Object.keys(EMPTY) as (keyof Project)[]) {
    // Missing from an older backup: the question is simply asked again.
    const value = project[key] ?? '';
    if (typeof value !== 'string' || value.length > LIMITS[key]) throw new BackupError('invalid');
    found[key] = value;
  }
  const files = onlyProject ? { photos: {}, voice: undefined } : unpackFiles(photos, voice, content.slice(end));
  const known = onlyKnownStyles(found);
  return { content: { project: known.project, ...files }, savedAt: date, ignored: known.ignored };
}

export async function openBackup(file: Uint8Array<ArrayBuffer>, typedKey: string): Promise<Opened> {
  checkFile(file);
  const key = await cipherKey(readKey(typedKey), file.subarray(SALT, NONCE), 'decrypt');
  const head = file.subarray(0, CONTENT);
  let content: ArrayBuffer;
  try {
    content = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: file.subarray(NONCE, CONTENT), additionalData: head },
      key,
      file.subarray(CONTENT),
    );
  } catch {
    throw new BackupError('not-opened');
  }
  return parse(file[NAME.length] ?? 0, content);
}

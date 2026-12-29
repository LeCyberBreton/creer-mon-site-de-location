// The welcome message, in the owner's own voice. It is optional: a text can do.
export type Voice = { id: string; type: string; seconds: number; bytes: ArrayBuffer };

export const LONGEST_SECONDS = 60;

// The first one can be played by the most visitors.
const TYPES = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'];
// Enough for a voice, and light to download.
const BITS_PER_SECOND = 64_000;

export const canRecord = () => 'MediaRecorder' in window && !!navigator.mediaDevices?.getUserMedia;

export function duration(seconds: number): string {
  return seconds === 1 ? '1 seconde' : `${seconds} secondes`;
}

// Tells a sound file from something else, by the bytes it starts with.
export function isSound(type: string, bytes: ArrayBuffer): boolean {
  const start = new Uint8Array(bytes.slice(0, 8));
  if (/^audio\/mp4(;|$)/.test(type)) return String.fromCharCode(...start.slice(4)) === 'ftyp';
  if (/^audio\/webm(;|$)/.test(type)) return [0x1a, 0x45, 0xdf, 0xa3].every((byte, i) => start[i] === byte);
  return false;
}

export type Recording = { stop: () => void; finished: Promise<Voice> };

// Asks for the microphone now, and gives it back as soon as the recording ends.
export async function record(): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const release = () => {
    for (const track of stream.getTracks()) track.stop();
  };
  try {
    const mimeType = TYPES.find((type) => MediaRecorder.isTypeSupported(type));
    const recorder = new MediaRecorder(stream, {
      audioBitsPerSecond: BITS_PER_SECOND,
      ...(mimeType && { mimeType }),
    });
    const parts: Blob[] = [];
    const start = performance.now();
    // A phone that goes to sleep would cut the message.
    const awake = navigator.wakeLock?.request('screen').catch(() => undefined);
    const finished = new Promise<Voice>((resolve, reject) => {
      recorder.ondataavailable = ({ data }) => parts.push(data);
      recorder.onerror = () => reject(new Error('recording stopped'));
      recorder.onstop = () => {
        const seconds = Math.max(1, Math.round((performance.now() - start) / 1000));
        const type = recorder.mimeType;
        new Blob(parts).arrayBuffer().then((bytes) => {
          if (isSound(type, bytes)) resolve({ id: crypto.randomUUID(), type, seconds, bytes });
          else reject(new Error('no sound'));
        }, reject);
      };
    }).finally(() => {
      release();
      awake?.then((lock) => lock?.release());
    });
    recorder.start();
    return { finished, stop: () => recorder.state !== 'inactive' && recorder.stop() };
  } catch (error) {
    release();
    throw error;
  }
}

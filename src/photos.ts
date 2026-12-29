import type { Voice } from './voice';

// The five photos of the first preview. Each one is a reduced copy: the original
// stays in the owner's gallery.
// "caption" is what the visitors of the site read.
export const VIEWS = [
  { slot: 'living', hash: '#photo-sejour', name: 'La pièce de vie', what: 'la pièce de vie', caption: 'La pièce de vie' },
  { slot: 'bedroom', hash: '#photo-chambre', name: 'Une chambre', what: 'une chambre', caption: 'Une chambre' },
  { slot: 'kitchen', hash: '#photo-cuisine', name: 'La cuisine', what: 'la cuisine', caption: 'La cuisine' },
  { slot: 'bathroom', hash: '#photo-eau', name: 'La salle d’eau', what: 'la salle d’eau', caption: 'La salle d’eau' },
  { slot: 'outside', hash: '#photo-exterieur', name: 'L’extérieur ou un détail', what: 'l’extérieur ou un détail', caption: 'Un autre regard' },
] as const;

export type Slot = (typeof VIEWS)[number]['slot'];
// "id" tells one photo from another without comparing their content.
export type Photo = { id: string; width: number; height: number; bytes: ArrayBuffer };
export type Photos = Partial<Record<Slot, Photo>>;

export const LONGEST_SIDE = 1600;
const MAX_FILE_BYTES = 50 * 1024 * 1024;

export const count = (photos: Photos) => VIEWS.filter(({ slot }) => photos[slot]).length;

// The views that have a photo. The one that opens the site comes first: the
// owner's choice, or else the first one there is.
export function coverFirst(cover: string, photos: Photos) {
  const views = VIEWS.filter(({ slot }) => photos[slot]);
  return [...views.filter(({ slot }) => slot === cover), ...views.filter(({ slot }) => slot !== cover)];
}

// Names every photo, and the voice if there is one.
export const mediaIds = (photos: Photos, voice?: Voice) =>
  [...VIEWS.map(({ slot }) => photos[slot]?.id ?? ''), ...(voice ? [voice.id] : [])].join();

// Draws the picture again at a smaller size, and keeps only what is drawn: the
// position, the date and everything else written in the original are left behind.
export async function prepare(file: Blob): Promise<Photo> {
  if (file.size > MAX_FILE_BYTES) throw new Error('too big');
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    const drawing = canvas.getContext('2d');
    if (!drawing) throw new Error('no canvas');
    drawing.fillStyle = '#fff';
    drawing.fillRect(0, 0, canvas.width, canvas.height);
    drawing.imageSmoothingQuality = 'high';
    drawing.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const copy = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    if (copy?.type !== 'image/jpeg') throw new Error('no copy');
    const { width, height } = canvas;
    return { id: crypto.randomUUID(), width, height, bytes: await copy.arrayBuffer() };
  } finally {
    picture.close();
  }
}

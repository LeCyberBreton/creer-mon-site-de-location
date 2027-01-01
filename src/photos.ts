import type { Voice } from './voice';

// The five photos of the first preview. Each one is a reduced copy: the original
// stays in the owner's gallery.
// "caption" is what the visitors of the site read, unless the owner changes it.
export const VIEWS = [
  { slot: 'living', hash: '#photo-sejour', captionHash: '#description-sejour', name: 'La pièce de vie', what: 'la pièce de vie', caption: 'La pièce de vie' },
  { slot: 'bedroom', hash: '#photo-chambre', captionHash: '#description-chambre', name: 'Une chambre', what: 'une chambre', caption: 'Une chambre' },
  { slot: 'kitchen', hash: '#photo-cuisine', captionHash: '#description-cuisine', name: 'La cuisine', what: 'la cuisine', caption: 'La cuisine' },
  { slot: 'bathroom', hash: '#photo-eau', captionHash: '#description-eau', name: 'La salle d’eau', what: 'la salle d’eau', caption: 'La salle d’eau' },
  { slot: 'outside', hash: '#photo-exterieur', captionHash: '#description-exterieur', name: 'L’extérieur ou un détail', what: 'l’extérieur ou un détail', caption: 'Un autre regard' },
] as const;

export type Slot = (typeof VIEWS)[number]['slot'];
// "id" tells one photo from another without comparing their content.
export type Photo = { id: string; width: number; height: number; bytes: ArrayBuffer };
export type Photos = Partial<Record<Slot, Photo>>;

// The owner's own words for each photo. Nothing means the prepared ones.
export type Captions = Record<`caption-${Slot}`, string>;
export const captionOf = ({ slot, caption }: (typeof VIEWS)[number], captions: Captions) =>
  captions[`caption-${slot}`].trim() || caption;

export const LONGEST_SIDE = 1600;
const MAX_FILE_BYTES = 50 * 1024 * 1024;

export const count = (photos: Photos) => VIEWS.filter(({ slot }) => photos[slot]).length;

// The views that have a photo. The one that opens the site comes first: the
// owner's choice, or else the first one there is.
export function coverFirst(cover: string, photos: Photos, captions: Captions) {
  const views = VIEWS.filter(({ slot }) => photos[slot]).map((view) => ({ ...view, caption: captionOf(view, captions) }));
  return [...views.filter(({ slot }) => slot === cover), ...views.filter(({ slot }) => slot !== cover)];
}

// Names every photo, and the voice if there is one.
export const mediaIds = (photos: Photos, voice?: Voice) =>
  [...VIEWS.map(({ slot }) => photos[slot]?.id ?? ''), ...(voice ? [voice.id] : [])].join();

// A part of a photo, in fractions of its width and height.
export type Area = { x: number; y: number; width: number; height: number };
const WHOLE: Area = { x: 0, y: 0, width: 1, height: 1 };

// What the owner takes away from a photo: places to hide, and what is left
// once the edges are cut. Both are measured on the photo as it was chosen.
export type Edits = { kept: Area; hidden: readonly Area[] };
export const NO_EDITS: Edits = { kept: WHOLE, hidden: [] };

// From a part of what is shown to the same part of the whole photo.
const inside = (shown: Area, part: Area): Area => ({
  x: shown.x + part.x * shown.width,
  y: shown.y + part.y * shown.height,
  width: part.width * shown.width,
  height: part.height * shown.height,
});
export const hide = ({ kept, hidden }: Edits, part: Area): Edits => ({ kept, hidden: [...hidden, inside(kept, part)] });
export const crop = ({ kept, hidden }: Edits, part: Area): Edits => ({ kept: inside(kept, part), hidden });

async function encode(canvas: HTMLCanvasElement): Promise<Photo> {
  const copy = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
  if (copy?.type !== 'image/jpeg') throw new Error('no copy');
  const { width, height } = canvas;
  return { id: crypto.randomUUID(), width, height, bytes: await copy.arrayBuffer() };
}

function canvasOf(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const drawing = canvas.getContext('2d', { willReadFrequently: true });
  if (!drawing) throw new Error('no canvas');
  return { canvas, drawing };
}

// Draws the picture again at a smaller size, and keeps only what is drawn: the
// position, the date and everything else written in the original are left behind.
export async function prepare(file: Blob): Promise<Photo> {
  if (file.size > MAX_FILE_BYTES) throw new Error('too big');
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
    const { canvas, drawing } = canvasOf(picture.width * scale, picture.height * scale);
    drawing.fillStyle = '#fff';
    drawing.fillRect(0, 0, canvas.width, canvas.height);
    drawing.imageSmoothingQuality = 'high';
    drawing.drawImage(picture, 0, 0, canvas.width, canvas.height);
    return await encode(canvas);
  } finally {
    picture.close();
  }
}

// A hidden place is replaced by one plain colour, taken around it, before the
// new file is written: nothing of what was there is left in the file.
export async function edit(photo: Photo, { kept, hidden }: Edits): Promise<Photo> {
  const picture = await createImageBitmap(new Blob([photo.bytes], { type: 'image/jpeg' }));
  try {
    const { canvas, drawing } = canvasOf(picture.width * kept.width, picture.height * kept.height);
    drawing.drawImage(picture, -Math.round(picture.width * kept.x), -Math.round(picture.height * kept.y));
    for (const place of hidden) {
      const left = Math.floor((place.x - kept.x) * picture.width);
      const top = Math.floor((place.y - kept.y) * picture.height);
      const width = Math.ceil(place.width * picture.width) + 1;
      const height = Math.ceil(place.height * picture.height) + 1;
      drawing.fillStyle = colourAround(drawing, left, top, width, height);
      drawing.fillRect(left, top, width, height);
    }
    return await encode(canvas);
  } finally {
    picture.close();
  }
}

// The average of the points just outside the place, never of those inside.
function colourAround(drawing: CanvasRenderingContext2D, left: number, top: number, width: number, height: number) {
  const { canvas } = drawing;
  const total = [0, 0, 0];
  let points = 0;
  for (const [x, y, w, h] of [
    [left, top - 3, width, 1],
    [left, top + height + 2, width, 1],
    [left - 3, top, 1, height],
    [left + width + 2, top, 1, height],
  ] as const) {
    const [x0, y0] = [Math.max(0, x), Math.max(0, y)];
    const [x1, y1] = [Math.min(canvas.width, x + w), Math.min(canvas.height, y + h)];
    if (x < 0 && w === 1) continue;
    if (y < 0 && h === 1) continue;
    if (x1 <= x0 || y1 <= y0) continue;
    const { data } = drawing.getImageData(x0, y0, x1 - x0, y1 - y0);
    for (let i = 0; i < data.length; i += 4) {
      for (const c of [0, 1, 2]) total[c]! += data[i + c]!;
      points += 1;
    }
  }
  return points ? `rgb(${total.map((sum) => Math.round(sum / points)).join(' ')})` : '#8a8f8c';
}

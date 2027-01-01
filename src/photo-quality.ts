import type { Photo } from './photos';

// What can spoil a photo. It is only a hint: the owner decides.
export type Flaw = 'blurred' | 'dark' | 'tilted';

// Grey levels from 0 to 255, line after line.
type Grey = { width: number; height: number; levels: Float32Array };

// The limits below were tried on some 340 photos of ordinary rooms: one in a
// hundred is called blurred, none dark, and one in twenty tilted. Once blurred,
// darkened or turned by 8 degrees on purpose, nearly all of them are found, and
// seven in ten for the last one.
const MOST_BLUR = 0.48;
const LEAST_LIGHT = 60;
const LEAST_TILT = 6;
const CLEAR_TILT = 2;

const BLUR_SIDE = 800;
const TILT_SIDE = 320;
const WIDEST_TILT = 12;

function grey(picture: ImageBitmap, longest: number): Grey {
  const scale = Math.min(1, longest / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  const width = (canvas.width = Math.max(1, Math.round(picture.width * scale)));
  const height = (canvas.height = Math.max(1, Math.round(picture.height * scale)));
  const drawing = canvas.getContext('2d', { willReadFrequently: true });
  if (!drawing) throw new Error('no canvas');
  drawing.imageSmoothingQuality = 'high';
  drawing.drawImage(picture, 0, 0, width, height);
  const { data } = drawing.getImageData(0, 0, width, height);
  const levels = new Float32Array(width * height);
  for (let i = 0; i < levels.length; i += 1) {
    levels[i] = 0.299 * data[4 * i]! + 0.587 * data[4 * i + 1]! + 0.114 * data[4 * i + 2]!;
  }
  return { width, height, levels };
}

// Blurring a sharp picture changes it a lot, a blurred one very little.
// From 0, sharp, to 1. "along" and "across" are the steps from a point to the next.
function blurAlong({ levels }: Grey, along: number, across: number, length: number, lines: number): number {
  const around = 4;
  let all = 0;
  let lost = 0;
  for (let line = 0; line < lines; line += 1) {
    const start = line * across;
    let sum = 0;
    for (let i = 0; i <= 2 * around; i += 1) sum += levels[start + i * along] ?? 0;
    for (let i = around; i + around + 1 < length; i += 1) {
      const at = start + i * along;
      const next = sum + levels[at + (around + 1) * along]! - levels[at - around * along]!;
      const change = Math.abs(levels[at + along]! - levels[at]!);
      all += change;
      lost += Math.max(0, change - Math.abs(next - sum) / (2 * around + 1));
      sum = next;
    }
  }
  return all ? 1 - lost / all : 0;
}

export const blur = (g: Grey): number =>
  Math.max(blurAlong(g, 1, g.width, g.width, g.height), blurAlong(g, g.width, 1, g.height, g.width));

export const light = ({ levels }: Grey): number => levels.reduce((sum, level) => sum + level, 0) / levels.length;

// A plain colour is not a photo of anything: there is nothing to say about it.
const isPlain = ({ levels }: Grey): boolean => levels.every((level) => Math.abs(level - levels[0]!) < 8);

// Walls, doors and windows give upright lines. Turning the picture little by
// little, they fall best into columns when it stands straight.
// Gives the angle, in degrees, and how clearly it stands out.
export function tilt({ width, height, levels }: Grey): { angle: number; clear: number } {
  const points: { x: number; y: number; weight: number }[] = [];
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const at = y * width + x;
      const sideways = Math.abs(levels[at + 1]! - levels[at - 1]!);
      const down = Math.abs(levels[at + width]! - levels[at - width]!);
      if (sideways > 12 && sideways > 1.5 * down) points.push({ x, y: y - height / 2, weight: Math.min(sideways, 60) });
    }
  }
  const scores: { angle: number; score: number }[] = [];
  for (let angle = -WIDEST_TILT; angle <= WIDEST_TILT; angle += 1) {
    const slope = Math.tan((angle * Math.PI) / 180);
    const columns = new Float64Array(width);
    for (const { x, y, weight } of points) {
      const column = Math.round(x + y * slope);
      if (column >= 0 && column < width) columns[column]! += weight;
    }
    let score = 0;
    for (let x = 1; x < width; x += 1) score += (columns[x]! - columns[x - 1]!) ** 2;
    scores.push({ angle, score });
  }
  scores.sort((a, b) => b.score - a.score);
  const best = scores[0]!;
  const usual = scores[WIDEST_TILT]!.score;
  return { angle: best.angle, clear: usual ? best.score / usual : 0 };
}

export async function flaws(photo: Photo): Promise<Flaw[]> {
  const picture = await createImageBitmap(new Blob([photo.bytes], { type: 'image/jpeg' }));
  try {
    const small = grey(picture, TILT_SIDE);
    if (isPlain(small)) return [];
    const found: Flaw[] = [];
    if (blur(grey(picture, BLUR_SIDE)) > MOST_BLUR) found.push('blurred');
    if (light(small) < LEAST_LIGHT) found.push('dark');
    const { angle, clear } = tilt(small);
    if (Math.abs(angle) >= LEAST_TILT && clear > CLEAR_TILT) found.push('tilted');
    return found;
  } finally {
    picture.close();
  }
}

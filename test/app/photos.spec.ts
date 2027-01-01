import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { createBackup, createKey, openBackup } from '../../src/backup';
import { EMPTY } from '../../src/project';

const button = (page: Page, name: string) => page.getByRole('button', { name });
const SECRET = 'SECRET-POSITION';

// A photo as a phone makes it: lying on its side, with a note that says so, and
// more notes such as the position.
async function phonePhoto(page: Page, width = 2400, height = 1200): Promise<Buffer> {
  const plain = await page.evaluate(
    async ([w, h]) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const drawing = canvas.getContext('2d')!;
      drawing.fillStyle = 'tomato';
      drawing.fillRect(0, 0, w / 2, h);
      drawing.fillStyle = 'skyblue';
      drawing.fillRect(w / 2, 0, w / 2, h);
      return canvas.toDataURL('image/jpeg').split(',')[1]!;
    },
    [width, height] as const,
  );
  const jpeg = Buffer.from(plain, 'base64');
  // One entry: orientation (0x0112) = 6, "turn it a quarter to the right".
  const notes = Buffer.concat([
    Buffer.from('Exif\0\0MM\0\x2a\0\0\0\x08\0\x01\x01\x12\0\x03\0\0\0\x01\0\x06\0\0\0\0\0\0', 'latin1'),
    Buffer.from(SECRET),
  ]);
  const header = Buffer.from([0xff, 0xe1, 0, 0]);
  header.writeUInt16BE(notes.length + 2, 2);
  return Buffer.concat([jpeg.subarray(0, 2), header, notes, jpeg.subarray(2)]);
}

async function pick(page: Page, buffer: Buffer, name = 'photo.jpg') {
  const choosing = page.waitForEvent('filechooser');
  await page.locator('.action button').click();
  await (await choosing).setFiles({ name, mimeType: 'image/jpeg', buffer });
}

async function add(page: Page, hash: string, buffer: Buffer) {
  await page.goto(`/${hash}`);
  await pick(page, buffer);
  await button(page, 'Non, garder cette photo').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vos photos');
}

const shown = (page: Page) =>
  page.locator('img').evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    return [img.naturalWidth, img.naturalHeight];
  });

test('a photo is reduced, upright, without its notes, and goes with the backup', async ({ page }) => {
  await page.goto('/');
  const photo = await phonePhoto(page);
  expect(photo.includes(SECRET)).toBe(true);
  await add(page, '#photo-sejour', photo);
  await expect(page.getByText('1 sur 5.')).toBeVisible();
  await page.reload();
  expect(await shown(page)).toEqual([800, 1600]);

  await page.goto('/#sauvegarde');
  const key = await page.locator('.key').innerText();
  await button(page, 'J’ai noté ma clé').click();
  const downloading = page.waitForEvent('download');
  await button(page, 'Télécharger la sauvegarde').click();
  const file = await readFile(await (await downloading).path());
  const { photos } = (await openBackup(new Uint8Array(file), key)).content;
  const kept = Buffer.from(photos.living!.bytes);
  expect(kept.includes(SECRET)).toBe(false);
  expect(kept.includes('Exif')).toBe(false);
  expect([photos.living!.width, photos.living!.height]).toEqual([800, 1600]);
  expect(Object.keys(photos)).toEqual(['living']);
  // Changing a photo is a change since the backup.
  await page.goto('/');
  await expect(page.getByText('Votre projet a changé depuis')).toHaveCount(0);
  await add(page, '#photo-cuisine', photo);
  await page.goto('/');
  await expect(page.getByText('Votre projet a changé depuis')).toBeVisible();
});

test('a photo that shows something risky is not kept', async ({ page }) => {
  await page.goto('/#photo-chambre');
  await pick(page, await phonePhoto(page, 300, 200));
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await button(page, 'Oui, ou je ne sais pas').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mieux vaut une autre photo');
  await page.getByRole('link', { name: 'Retour' }).click();
  await expect(page.getByText('0 sur 5.')).toBeVisible();
});

// What is seen at a place of the last photo on the screen, in fractions of its
// size, and how many of its points have green in them.
const look = (page: Page, x = 0, y = 0) =>
  page.locator('img').last().evaluate(
    async (img: HTMLImageElement, [x, y]) => {
      await img.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight });
      const drawing = canvas.getContext('2d')!;
      // Safari can say that the image is ready a moment before it can be drawn:
      // until then the drawing is empty, and would prove nothing.
      const end = performance.now() + 5000;
      do {
        if (performance.now() > end) throw new Error('the image was never drawn');
        await new Promise((resolve) => setTimeout(resolve, 5));
        drawing.drawImage(img, 0, 0);
      } while (drawing.getImageData(0, 0, 1, 1).data[3] !== 255);
      const [r, g, b] = drawing.getImageData(x! * canvas.width, y! * canvas.height, 1, 1).data;
      const colour = r! > 200 && b! < 60 && g! < 60 ? 'red' : b! > 200 && r! < 60 && g! < 60 ? 'blue' : g! > 200 && r! < 60 && b! < 60 ? 'green' : 'other';
      const { data } = drawing.getImageData(0, 0, canvas.width, canvas.height);
      let green = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i + 1]! > 40) green += 1;
      return { colour, green };
    },
    [x, y] as const,
  );
const colourAt = async (page: Page, x: number, y: number) => (await look(page, x, y)).colour;

// Red, with a green secret in the lower right part.
async function photoWithSecret(page: Page): Promise<Buffer> {
  const picture = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 800, height: 400 });
    const drawing = canvas.getContext('2d')!;
    drawing.fillStyle = 'rgb(255 0 0)';
    drawing.fillRect(0, 0, 800, 400);
    drawing.fillStyle = 'rgb(0 255 0)';
    drawing.fillRect(580, 280, 40, 40);
    return canvas.toDataURL('image/jpeg', 0.95).split(',')[1]!;
  });
  return Buffer.from(picture, 'base64');
}

test('a place can be hidden: nothing of it is left in the photo that is kept', async ({ page }) => {
  await page.goto('/#photo-chambre');
  await pick(page, await photoWithSecret(page));
  expect(await colourAt(page, 0.75, 0.75)).toBe('green');
  await button(page, 'Oui, ou je ne sais pas').click();
  await button(page, 'Cacher un endroit').click();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  const box = (await page.locator('.editing').boundingBox())!;
  await page.locator('.editing').click({ position: { x: box.width * 0.75, y: box.height * 0.75 } });
  await button(page, 'Cacher cet endroit').click();
  await expect(button(page, 'Non, garder cette photo')).toBeVisible();
  // The question is asked again on what is left.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Que voit-on sur cette photo ?');
  expect(await colourAt(page, 0.75, 0.75)).toBe('red');
  await button(page, 'Annuler le dernier changement').click();
  expect(await colourAt(page, 0.75, 0.75)).toBe('green');

  // The same with the buttons only, as with a keyboard.
  await button(page, 'Oui, ou je ne sais pas').click();
  await button(page, 'Cacher un endroit').click();
  for (const name of ['À droite', 'Plus bas']) for (let i = 0; i < 6; i += 1) await button(page, name).click();
  await button(page, 'Cacher cet endroit').click();
  await expect(button(page, 'Non, garder cette photo')).toBeVisible();
  await button(page, 'Non, garder cette photo').click();
  await expect(page.getByText('1 sur 5.')).toBeVisible();
  await page.reload();
  expect((await look(page)).green).toBe(0);
});

test('an edge can be cut, also on a photo already kept, and what was hidden stays hidden', async ({ page }) => {
  await page.goto('/');
  await add(page, '#photo-chambre', await photoWithSecret(page));
  await page.getByRole('link', { name: 'Changer : une chambre' }).click();
  await button(page, 'Cacher ou couper une partie').click();
  await button(page, 'Couper un bord').click();
  // Part of the photo is always left.
  for (let i = 0; i < 14; i += 1) await button(page, 'Couper à gauche').click();
  await expect(button(page, 'Couper à gauche')).toHaveAttribute('aria-disabled', 'true');
  await button(page, 'Remettre la photo entière').click();
  await expect(button(page, 'Couper la photo')).toBeDisabled();
  for (let i = 0; i < 10; i += 1) await button(page, 'Couper à gauche').click();
  await button(page, 'Couper la photo').click();
  await expect(button(page, 'Non, garder cette photo')).toBeVisible();
  expect(await shown(page)).toEqual([400, 400]);
  expect(await colourAt(page, 0.5, 0.75)).toBe('green');

  await button(page, 'Oui, ou je ne sais pas').click();
  await button(page, 'Cacher un endroit').click();
  const box = (await page.locator('.editing').boundingBox())!;
  await page.locator('.editing').click({ position: { x: box.width * 0.5, y: box.height * 0.75 } });
  await button(page, 'Cacher cet endroit').click();
  await expect(button(page, 'Non, garder cette photo')).toBeVisible();
  expect(await colourAt(page, 0.5, 0.75)).toBe('red');
  await button(page, 'Oui, ou je ne sais pas').click();
  await button(page, 'Couper un bord').click();
  for (let i = 0; i < 5; i += 1) await button(page, 'Couper en haut').click();
  await button(page, 'Couper la photo').click();
  await expect(button(page, 'Non, garder cette photo')).toBeVisible();
  expect(await shown(page)).toEqual([400, 300]);
  for (const y of [0.1, 0.3, 0.5, 0.66, 0.8, 0.95]) expect(await colourAt(page, 0.5, y)).toBe('red');
  await button(page, 'Non, garder cette photo').click();
  // The one it replaces can still be taken back.
  await expect(button(page, 'Reprendre la photo précédente')).toBeVisible();
});

// A room in a few lines: walls, a door, two windows and a tiled floor.
async function room(page: Page, filter: string, turn = 0): Promise<Buffer> {
  const picture = await page.evaluate(
    ([filter, turn]) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 1200, height: 900 });
      const drawing = canvas.getContext('2d')!;
      drawing.filter = filter;
      drawing.fillStyle = '#d8cdbb';
      drawing.fillRect(0, 0, 1200, 900);
      drawing.translate(600, 450);
      drawing.rotate((turn * Math.PI) / 180);
      drawing.translate(-600, -450);
      for (const [x, y, w, h, colour] of [
        [120, 200, 180, 500, '#7a5636'],
        [450, 180, 200, 260, '#f6fbff'],
        [800, 180, 200, 260, '#f6fbff'],
        [440, 560, 420, 140, '#4f6f8f'],
      ] as const) {
        drawing.fillStyle = '#3b3b3b';
        drawing.fillRect(x - 8, y - 8, w + 16, h + 16);
        drawing.fillStyle = colour;
        drawing.fillRect(x, y, w, h);
      }
      return canvas.toDataURL('image/jpeg', 0.9).split(',')[1]!;
    },
    [filter, turn] as const,
  );
  return Buffer.from(picture, 'base64');
}

test('a blurred, dark or tilted photo is pointed out, and can be kept all the same', async ({ page, browserName }) => {
  const title = page.getByRole('heading', { level: 1 });
  await page.goto('/#photo-chambre');
  await pick(page, await room(page, 'none', 8));
  await expect(title).toHaveText('Cette photo semble penchée');
  await expect(title).toBeFocused();
  await expect(button(page, 'Refaire ou choisir une autre photo')).toBeVisible();
  // Safari does not draw these two effects.
  if (browserName !== 'webkit') {
    await pick(page, await room(page, 'blur(5px)'));
    await expect(title).toHaveText('Cette photo semble floue');
    await pick(page, await room(page, 'brightness(0.25)'));
    await expect(title).toHaveText('Cette photo semble sombre');
  }
  await button(page, 'Continuer avec cette photo').click();
  await expect(title).toHaveText('Que voit-on sur cette photo ?');
  await button(page, 'Non, garder cette photo').click();
  await expect(page.getByText('1 sur 5.')).toBeVisible();
  // A good one goes straight to the question.
  await page.goto('/#photo-cuisine');
  await pick(page, await room(page, 'none'));
  await expect(title).toHaveText('Que voit-on sur cette photo ?');
});

test('the description of a photo is shown, can be changed, and goes with the backup', async ({ page }) => {
  await page.goto('/');
  // Without a photo there is nothing to describe.
  await page.goto('/#description-sejour');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vos photos');
  await add(page, '#photo-sejour', await phonePhoto(page, 400, 200));
  await expect(page.getByText('Description : « La pièce de vie »')).toBeVisible();
  await page.getByRole('link', { name: 'Changer la description : la pièce de vie' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(page.getByRole('textbox')).toHaveValue('La pièce de vie');
  await page.getByRole('textbox').fill('  Le salon de Martin <b>ouvert</b> ');
  await expect(page.getByText('Votre réponse est enregistrée')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('textbox')).toHaveValue('  Le salon de Martin <b>ouvert</b> ');
  await button(page, 'Valider la description').click();
  await expect(page.getByText('Description : « Le salon de Martin <b>ouvert</b> »')).toBeVisible();
  await page.goto('/#proposition-1');
  await expect(page.getByRole('article').getByAltText('Le salon de Martin <b>ouvert</b>')).toBeVisible();

  // Nothing written: the prepared words come back.
  await page.goto('/#description-sejour');
  await page.getByRole('textbox').fill('');
  await button(page, 'Valider la description').click();
  await expect(page.getByText('Description : « La pièce de vie »')).toBeVisible();

  const key = createKey();
  const project = { ...EMPTY, commune: 'Exempleville', 'caption-kitchen': 'La cuisine de Jean' };
  const file = await createBackup({ project, photos: {}, voice: undefined }, key, new Date());
  expect((await openBackup(file, key)).content.project).toEqual(project);
});

// The same photo, with the day it was taken among its notes.
function takenOn(photo: Buffer, day: string, little: boolean): Buffer {
  const two = (n: number) => { const b = Buffer.alloc(2); little ? b.writeUInt16LE(n) : b.writeUInt16BE(n); return b; };
  const four = (n: number) => { const b = Buffer.alloc(4); little ? b.writeUInt32LE(n) : b.writeUInt32BE(n); return b; };
  const notes = Buffer.concat([
    Buffer.from(`Exif\0\0${little ? 'II' : 'MM'}`), two(42), four(8),
    // One entry that points to the other list, which has one entry: the date.
    two(1), two(0x8769), two(4), four(1), four(26), four(0),
    two(1), two(0x9003), two(2), four(20), four(44), four(0),
    Buffer.from(`${day} 12:00:00\0`),
  ]);
  const size = Buffer.alloc(2);
  size.writeUInt16BE(notes.length + 2);
  return Buffer.concat([photo.subarray(0, 2), Buffer.from([0xff, 0xe1]), size, notes, photo.subarray(2)]);
}

test('a photo of more than two years is kept only if it is still true', async ({ page }) => {
  const photo = await phonePhoto(page, 400, 200);
  const day = (years: number, days: number) => {
    const date = new Date();
    date.setFullYear(date.getFullYear() - years, date.getMonth(), date.getDate() - days);
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join(':');
  };
  const title = page.getByRole('heading', { level: 1 });
  await page.goto('/#photo-sejour');
  for (const little of [true, false]) {
    await pick(page, takenOn(photo, day(2, 2), little));
    await expect(title).toHaveText('Cette photo a plus de deux ans');
    await expect(title).toBeFocused();
  }
  // A recent one, a clock that was never set, and notes cut short ask nothing.
  const cut = takenOn(photo, day(5, 0), true);
  cut.writeUInt32LE(0xfffffff0, 2 + 4 + 6 + 8 + 2 + 8);
  for (const other of [takenOn(photo, day(1, 300), true), takenOn(photo, '0000:00:00', false), cut]) {
    await page.goto('/');
    await page.goto('/#photo-sejour');
    await pick(page, other);
    await expect(title).toHaveText('Que voit-on sur cette photo ?');
  }
  await page.goto('/');
  await page.goto('/#photo-sejour');
  await pick(page, takenOn(photo, day(10, 0), true));
  await button(page, 'Oui, elle est toujours fidèle').click();
  await button(page, 'Non, garder cette photo').click();
  await expect(page.getByText('1 sur 5.')).toBeVisible();
});

test('a file that is not a photo is refused with an explanation', async ({ page }) => {
  await page.goto('/#photo-chambre');
  await pick(page, Buffer.from('not a photo'));
  await expect(page.getByRole('alert')).toContainText('n’a pas pu être lu comme une photo');
  await expect(button(page, 'Choisir ou prendre une photo')).toBeEnabled();
});

test('a photo replaced or removed can be taken back', async ({ page }) => {
  await page.goto('/');
  await add(page, '#photo-chambre', await phonePhoto(page, 400, 200));
  await add(page, '#photo-chambre', await phonePhoto(page, 600, 200));
  expect(await shown(page)).toEqual([200, 600]);
  await button(page, 'Reprendre la photo précédente').click();
  await expect(button(page, 'Reprendre la photo précédente')).toHaveCount(0);
  await page.reload();
  expect(await shown(page)).toEqual([200, 400]);

  await page.getByRole('link', { name: 'Changer : une chambre' }).click();
  await button(page, 'Retirer cette photo').click();
  await expect(page.getByText('0 sur 5.')).toBeVisible();
  await button(page, 'Reprendre la photo précédente').click();
  await expect(page.getByText('1 sur 5.')).toBeVisible();
});

test('restoring brings the photos back, and undoing it brings back the others', async ({ page }) => {
  await page.goto('/');
  await add(page, '#photo-chambre', await phonePhoto(page, 400, 200));
  const bytes = new Uint8Array(await phonePhoto(page, 300, 300)).buffer;
  const photo = { id: 'one', width: 300, height: 300, bytes };
  const key = createKey();
  const project = { ...EMPTY, commune: 'Exempleville' };
  const file = await createBackup({ project, photos: { living: photo, kitchen: photo }, voice: undefined }, key, new Date());

  await page.goto('/#restauration');
  await pick(page, Buffer.from(file), 'copie.monsite');
  await page.getByRole('textbox').fill(key);
  await button(page, 'Ouvrir la sauvegarde').click();
  await expect(page.getByText('Votre projet actuel : 1 photo.')).toBeVisible();
  await expect(page.getByText('Exempleville, 2 photos.')).toBeVisible();
  await button(page, 'Remplacer mon projet').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Votre projet est restauré');
  await button(page, 'Annuler et reprendre').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Créer mon site de location');
  await page.goto('/#photos');
  await page.reload();
  await expect(page.locator('img')).toHaveCount(1);
  await expect(page.getByAltText('Votre photo : une chambre')).toBeVisible();
});

test('photos hidden in a wrong backup are refused', async () => {
  const key = createKey();
  const project = { ...EMPTY, commune: 'Exempleville' };
  const page = { id: 'one', width: 1, height: 1, bytes: new TextEncoder().encode('<script>').buffer };
  const file = await createBackup({ project, photos: { living: page }, voice: undefined }, key, new Date());
  await expect(openBackup(file, key)).rejects.toThrow('invalid');
});

test('a photo never appears without its image', async ({ page }) => {
  await page.goto('/');
  await add(page, '#photo-chambre', await phonePhoto(page, 400, 200));
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector('img:not([src])')) document.documentElement.dataset.empty = 'yes';
    }).observe(document, { childList: true, subtree: true });
  });
  await page.reload();
  expect(await shown(page)).toEqual([200, 400]);
  await expect(page.locator('html')).not.toHaveAttribute('data-empty');
});

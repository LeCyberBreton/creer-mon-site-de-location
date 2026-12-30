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
      drawing.fillStyle = 'red';
      drawing.fillRect(0, 0, w / 2, h);
      drawing.fillStyle = 'blue';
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

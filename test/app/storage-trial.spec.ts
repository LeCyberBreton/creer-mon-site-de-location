import { expect, test } from '@playwright/test';

const URL_PATH = '/essai-stockage';

test('files saved by the trial are found again in a new tab, then erased', async ({ context, page }) => {
  test.setTimeout(90_000);
  await page.goto(URL_PATH);
  await page.getByRole('button', { name: 'Lancer l’essai' }).click();
  await expect(page.getByText('C’est enregistré.')).toBeVisible({ timeout: 60_000 });
  await page.close();

  const later = await context.newPage();
  await later.goto(URL_PATH);
  await expect(later.getByText('Tout est là.')).toBeVisible({ timeout: 30_000 });
  await expect(later.getByText('Photos retrouvées : 60 sur 60')).toBeVisible();
  await expect(later.getByText('Enregistrements retrouvés : 20 sur 20')).toBeVisible();

  await later.getByRole('button', { name: 'Effacer l’essai' }).click();
  await expect(later.getByRole('button', { name: 'Lancer l’essai' })).toBeVisible();
});

test('the trial reports a damaged file', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto(URL_PATH);
  await page.getByRole('button', { name: 'Lancer l’essai' }).click();
  await expect(page.getByText('C’est enregistré.')).toBeVisible({ timeout: 60_000 });
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('storage-trial', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const change = request.result.transaction('files', 'readwrite');
          change.objectStore('files').put(new Blob([new Uint8Array(4 * 1024 * 1024)]), 0);
          change.objectStore('files').delete(79);
          change.oncomplete = () => {
            request.result.close();
            resolve();
          };
        };
      }),
  );
  await page.reload();
  await expect(page.getByText('Il manque des fichiers.')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Photos retrouvées : 59 sur 60')).toBeVisible();
  await expect(page.getByText('Enregistrements retrouvés : 19 sur 20')).toBeVisible();
});

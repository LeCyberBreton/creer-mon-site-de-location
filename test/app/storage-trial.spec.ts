import { expect, type Page, test } from '@playwright/test';

const URL_PATH = '/essai-stockage';

async function saveFiles(page: Page): Promise<void> {
  await page.goto(URL_PATH);
  await page.getByRole('button', { name: 'Lancer l’essai' }).click();
  // On the whole page, so that a failure shows what the page says.
  await expect(page.locator('main')).toContainText(/C’est enregistré|a échoué/, { timeout: 45_000 });
  await expect(page.locator('main')).toContainText('C’est enregistré');
}

test('files saved by the trial are found again in a new tab, then erased', async ({ context, page }) => {
  test.setTimeout(90_000);
  await saveFiles(page);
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
  await saveFiles(page);
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('storage-trial', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const change = request.result.transaction('files', 'readwrite');
          change.objectStore('files').put(new ArrayBuffer(4 * 1024 * 1024), 0);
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

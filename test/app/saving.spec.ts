import { expect, test } from '@playwright/test';

const QUESTION = 'Dans quelle commune est votre location ?';
const SAVED = 'Votre réponse est enregistrée sur cet appareil.';

test.describe('without a connection', () => {
  test.use({ serviceWorkers: 'allow' });

  test('an answer is kept without pressing anything, and found again offline', async ({ context, page }) => {
    await page.goto('/');
    await expect(page.getByText('s’ouvre aussi sans connexion')).toBeVisible();
    await page.goto('/#commune');
    await page.getByLabel(QUESTION).pressSequentially('Exempleville');
    await expect(page.getByText(SAVED)).toBeVisible();
    await page.close();

    await context.setOffline(true);
    const later = await context.newPage();
    await later.goto('/');
    await expect(later.getByText('Commune : Exempleville')).toBeVisible();
    await later.getByRole('link', { name: 'Modifier la commune' }).click();
    await expect(later.getByLabel(QUESTION)).toHaveValue('Exempleville');
  });
});

test('the page says when an answer could not be saved', async ({ page }) => {
  await page.addInitScript(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.goto('/#commune');
  await page.getByLabel(QUESTION).fill('Exempleville');
  await expect(page.getByRole('alert')).toContainText('Votre réponse n’est pas enregistrée.');
  await expect(page.getByText(SAVED)).toHaveCount(0);
});

test('answers that cannot be read are never replaced', async ({ page }) => {
  await page.goto('/#commune');
  await page.getByLabel(QUESTION).fill('Exempleville');
  await expect(page.getByText(SAVED)).toBeVisible();

  await page.addInitScript(() => {
    if (sessionStorage.getItem('readable')) return;
    IDBObjectStore.prototype.get = () => {
      throw new DOMException('broken', 'UnknownError');
    };
  });
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('n’ont pas pu être lues');
  await page.getByLabel(QUESTION).fill('Autreville');

  await page.evaluate(() => sessionStorage.setItem('readable', 'yes'));
  await page.reload();
  await expect(page.getByLabel(QUESTION)).toHaveValue('Exempleville');
});

test('nothing is lost when the page closes right after the last letter', async ({ context, page }) => {
  await page.goto('/#commune');
  await page.getByLabel(QUESTION).pressSequentially('Exempleville');
  await page.close();

  const later = await context.newPage();
  await later.goto('/#commune');
  await expect(later.getByLabel(QUESTION)).toHaveValue('Exempleville');
});

test('an answer the database had no time to write is found again, then written', async ({ context, page }) => {
  // Closing the page at the wrong moment cancels the writing.
  await page.addInitScript(() => {
    IDBTransaction.prototype.commit = function () {
      this.abort();
    };
  });
  await page.goto('/#commune');
  await page.getByLabel(QUESTION).fill('Exempleville');
  await page.close();

  const later = await context.newPage();
  const waiting = () => later.evaluate(() => localStorage.length);
  await later.goto('/#commune');
  await expect(later.getByLabel(QUESTION)).toHaveValue('Exempleville');
  await expect.poll(waiting).toBe(0);
  await later.reload();
  await expect(later.getByLabel(QUESTION)).toHaveValue('Exempleville');

  // Nothing is left aside once an answer is written.
  await later.getByLabel(QUESTION).fill('Autreville');
  await expect(later.getByText(SAVED)).toBeVisible();
  expect(await waiting()).toBe(0);
});

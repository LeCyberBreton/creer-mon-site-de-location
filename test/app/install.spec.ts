import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

const OFFLINE_READY = 'Cette page s’ouvre aussi sans connexion.';

test('the application opens again without a connection', async ({ context, page }) => {
  await page.goto('/');
  await expect(page.getByText(OFFLINE_READY)).toBeVisible();
  await page.close();

  await context.setOffline(true);
  const later = await context.newPage();
  const errors: string[] = [];
  later.on('pageerror', (e) => errors.push(e.message));
  await later.goto('/');
  await expect(later.getByRole('heading', { level: 1, name: 'Créer mon site de location' })).toBeVisible();
  // The style sheet is there too.
  await expect(later.locator('h1')).toHaveCSS('color', 'rgb(20, 22, 28)');
  expect(errors).toEqual([]);
});

test('the browser finds what it needs to install the application', async ({ page, request }) => {
  await page.goto('/');
  const address = await page.locator('link[rel="manifest"]').getAttribute('href');
  const response = await request.get(address ?? '');
  expect(response.headers()['content-type']).toContain('application/manifest+json');
  const manifest = await response.json();
  expect(manifest).toMatchObject({ lang: 'fr', start_url: '/', display: 'standalone' });

  const icons: string[] = manifest.icons.map((icon: { src: string }) => icon.src);
  const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  for (const icon of [...icons, apple ?? '']) {
    expect((await request.get(icon)).headers()['content-type']).toBe('image/png');
  }
});

test('one button installs the application when the browser allows it', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Pour l’installer')).toBeVisible();
  await page.evaluate(() => {
    const offer = Object.assign(new Event('beforeinstallprompt'), {
      prompt: async () => window.dispatchEvent(new Event('appinstalled')),
    });
    window.dispatchEvent(offer);
  });
  await page.getByRole('button', { name: 'Installer l’application' }).click();
  await expect(page.getByText('« Mon site » est installé sur cet appareil.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Installer l’application' })).toHaveCount(0);
});

import { expect, test } from '@playwright/test';
import { headerProblems } from './headers.ts';

// This setting keeps the main button above the keyboard on Android. Safari says
// that it does not know it, and changes nothing else.
const SAFARI_VIEWPORT_NOTICE = 'Viewport argument key "interactive-widget" not recognized and ignored.';

test('the home page says what the app is and that it is not ready', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.getByRole('heading', { level: 1, name: 'Créer mon site de location' })).toBeVisible();
  await expect(page.getByText('L’application est en préparation.')).toBeVisible();
  await expect(page.getByText('Il reste 5 étapes avant l’ouverture de votre site.')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Maison : 0 fenêtre allumée sur 5' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'À faire' })).toHaveCount(5);
  await expect(page.getByRole('link', { name: 'Voir le code source' })).toBeVisible();
});

for (const path of ['/', '/#installer', '/#commune', '/#nom', '/#personnes', '/#photos', '/#style-lieu', '/#style-sejours', '/#propositions', '/#proposition-1', '/#apercu', '/#message', '/#message-texte', '/#photo-sejour', '/#photo-exterieur', '/#sauvegarde', '/#restauration', '/essai-stockage']) {
  test(`${path} calls no other site and raises no error`, async ({ page, baseURL }) => {
    const external: string[] = [];
    const errors: string[] = [];
    page.on('request', (r) => {
      if (new URL(r.url()).origin !== baseURL) external.push(r.url());
    });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && m.text() !== SAFARI_VIEWPORT_NOTICE) errors.push(m.text());
    });
    await page.goto(path, { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(external).toEqual([]);
    expect(errors).toEqual([]);
  });

  test.describe('from the server', () => {
    // Files kept for offline use come without some of their headers: this test
    // reads what the server sends.
    test.use({ serviceWorkers: 'block' });

    test(`${path} every file is sent with the security headers`, async ({ page }) => {
      const problems: string[] = [];
      page.on('response', (r) => {
        for (const p of headerProblems(r.headers())) problems.push(`${r.url()} ${p}`);
      });
      await page.goto(path, { waitUntil: 'networkidle' });
      expect(problems).toEqual([]);
    });
  });

  test(`${path} text is at least 18 pixels and touch targets at least 48`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Vérification')).toHaveCount(0);
    const sizes = await page
      .locator('main *, footer *')
      .evaluateAll((all) => all.map((e) => parseFloat(getComputedStyle(e).fontSize)));
    expect(sizes.length).toBeGreaterThan(0);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(18);
    for (const target of await page.locator('a:visible, button:visible, input:visible, textarea:visible').all()) {
      expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(48);
    }
  });

  test(`${path} nothing overflows on a narrow screen with text at 200 %`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

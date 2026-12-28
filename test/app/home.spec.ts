import { expect, test } from '@playwright/test';
import { headerProblems, NO_NETWORK_REPORTS } from './headers.ts';

test('the home page says what the app is and that it is not ready', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.getByRole('heading', { level: 1, name: 'Sitoloc' })).toBeVisible();
  await expect(page.getByText('L’application est en préparation.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Voir le code source' })).toBeVisible();
});

test('the page calls no other site and raises no error', async ({ page, baseURL }) => {
  const external: string[] = [];
  const errors: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).origin !== baseURL) external.push(r.url());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test('every file is sent with the security headers', async ({ page }) => {
  const problems: string[] = [];
  page.on('response', (r) => {
    for (const p of headerProblems(r.headers())) problems.push(`${r.url()} ${p}`);
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(problems).toEqual([]);
});

// Read without the page: simulated Safari does not show this header as it was sent.
test('the server asks for no network error report', async ({ request }) => {
  for (const path of ['/', '/icon.svg']) {
    expect((await request.get(path)).headers()['nel']).toBe(NO_NETWORK_REPORTS);
  }
});

test('text is at least 18 pixels and touch targets at least 48', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const sizes = await page
    .locator('main *, footer *')
    .evaluateAll((all) => all.map((e) => parseFloat(getComputedStyle(e).fontSize)));
  expect(sizes.length).toBeGreaterThan(0);
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(18);
  for (const target of await page.locator('a, button').all()) {
    expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(48);
  }
});

test('nothing overflows on a narrow screen with text at 200 %', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

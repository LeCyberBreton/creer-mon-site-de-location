import { expect, type Page, test } from '@playwright/test';
import { EMPTY } from '../../src/project';
import { DESIGNS, findDesign, isOn, SETTINGS, toggle } from '../../src/styles';

const button = (page: Page, name: string) => page.getByRole('button', { name });
const title = (page: Page) => page.getByRole('heading', { level: 1 });
const setting = (page: Page, name: string) => page.getByRole('checkbox', { name });
const site = (page: Page) => page.locator('.site');

async function keepStyle(page: Page, n = 1) {
  await page.goto('/#nom');
  await page.getByRole('textbox').fill('Le Gîte Martin');
  await page.goto('/#message-texte');
  await page.getByRole('textbox').fill('Bienvenue chez nous.');
  await page.goto(`/#proposition-${n}`);
  await button(page, 'Garder ce style').click();
  await expect(title(page)).toHaveText('Votre site');
}

async function addPhotos(page: Page) {
  const picture = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 400, height: 300 });
    canvas.getContext('2d')?.fillRect(0, 0, 400, 300);
    return canvas.toDataURL('image/png').split(',')[1] ?? '';
  });
  const views = ['sejour', 'chambre', 'cuisine', 'eau', 'exterieur'];
  for (const [i, view] of views.entries()) {
    await page.goto(`/#photo-${view}`);
    const choosing = page.waitForEvent('filechooser');
    await button(page, 'Choisir').click();
    await (await choosing).setFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(picture, 'base64') });
    await button(page, 'Non, garder').click();
    await expect(page.getByText(`${i + 1} sur 5`)).toBeVisible();
  }
}

test('every setting can be undone, on every style', () => {
  for (const { id, place, shape } of DESIGNS) {
    const project = { ...EMPTY, commune: 'Exempleville', design: id };
    for (const { key } of SETTINGS) {
      const changed = toggle(key, project);
      expect(isOn(key, changed), `${id} ${key}`).toBe(!isOn(key, project));
      expect(findDesign(changed.design)).toMatchObject({ place, shape });
      for (const other of SETTINGS) {
        if (other.key !== key) expect(isOn(other.key, changed)).toBe(isOn(other.key, project));
      }
      expect(toggle(key, changed)).toEqual(project);
    }
  }
});

test('the settings change the preview at once, without touching the content', async ({ page }) => {
  await keepStyle(page);
  const words = await site(page).innerText();
  const look = () =>
    site(page).evaluate((e) => {
      const { backgroundColor, fontSize } = getComputedStyle(e);
      return { backgroundColor, fontSize: parseFloat(fontSize) };
    });
  const before = await look();
  await button(page, 'Régler l’apparence').click();
  await expect(page.getByRole('heading', { name: 'Touchez pour essayer' })).toBeFocused();
  await expect(page.getByRole('checkbox')).toHaveCount(4);

  await setting(page, 'Fond sombre').check();
  const dark = await look();
  expect(dark.backgroundColor).not.toBe(before.backgroundColor);
  await setting(page, 'Plus de couleur').check();
  expect((await look()).backgroundColor).not.toBe(dark.backgroundColor);
  await setting(page, 'Grand texte').check();
  expect((await look()).fontSize).toBeGreaterThan(before.fontSize * 1.15);
  await setting(page, 'Grandes photos').check();
  await expect(site(page)).toHaveClass(/site-large-photos/);
  expect(await site(page).innerText()).toBe(words);

  // Kept without pressing anything else, and "back" closes the settings only.
  await page.reload();
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(4);
  for (const { name } of SETTINGS) await setting(page, name).uncheck();
  expect(await look()).toEqual(before);
  await button(page, 'Terminé').click();
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await expect(button(page, 'Régler l’apparence')).toBeVisible();
});

test('opening the settings leaves the site where it was', async ({ page }) => {
  await keepStyle(page);
  await page.evaluate(() => scrollTo(0, 100));
  // A click made by the page: the test tool would scroll before its own.
  await button(page, 'Régler l’apparence').evaluate((e: HTMLElement) => e.click());
  await expect(page.getByRole('checkbox')).toHaveCount(4);
  expect(await page.evaluate(() => scrollY)).toBe(100);
});

test('the preview without a style leads to the questions', async ({ page }) => {
  await page.goto('/#reglages');
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await button(page, 'Choisir un style').click();
  await expect(title(page)).toHaveText('Où se trouve votre logement ?');
});

test('large photos and large text fit every shape, even with text at 200 %', async ({ page }) => {
  await keepStyle(page);
  await addPhotos(page);
  const larger: number[] = [];
  await page.setViewportSize({ width: 412, height: 839 });
  for (const n of [1, 2, 3, 4, 5, 6]) {
    await page.goto(`/#proposition-${n}`);
    await button(page, 'Garder ce style').click();
    await expect(title(page)).toHaveText('Votre site');
    const small = await site(page).locator('figure img').nth(1).boundingBox();
    await button(page, 'Régler l’apparence').evaluate((e: HTMLElement) => e.click());
    await expect(page.getByRole('checkbox')).toHaveCount(4);
    // Something else than the photo shows, so that the colours are seen changing.
    const end = await site(page).locator('header').evaluate((e) => e.getBoundingClientRect().bottom);
    expect(end, `proposal ${n}`).toBeLessThan((await page.locator('.action').boundingBox())?.y ?? 0);
    await setting(page, 'Grandes photos').check();
    await setting(page, 'Grand texte').check();
    const large = await site(page).locator('figure img').nth(1).boundingBox();
    if (!small || !large) throw new Error('no photo');
    // Tradition already gives them the whole width.
    if (large.width > small.width) larger.push(n);
    expect(large.width, `proposal ${n}`).toBe(412);
    for (const [width, size] of [[320, '200%'], [768, '100%'], [1280, '100%']] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate((s) => (document.documentElement.style.fontSize = s), size);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `proposal ${n}, ${width} pixels`).toBeLessThanOrEqual(0);
    }
    await page.evaluate(() => (document.documentElement.style.fontSize = ''));
    await page.setViewportSize({ width: 412, height: 839 });
    await setting(page, 'Grandes photos').uncheck();
    await setting(page, 'Grand texte').uncheck();
  }
  expect(larger.length).toBeGreaterThanOrEqual(5);
});

test('the owner chooses the photo that opens the site', async ({ page }) => {
  await keepStyle(page);
  await addPhotos(page);
  await page.goto('/#apercu');
  await expect(page.locator('.site-cover img')).toHaveAttribute('alt', 'La pièce de vie');
  await page.goto('/#photos');
  await expect(page.getByText('Photo principale')).toHaveCount(1);
  await button(page, 'Ouvrir le site avec la cuisine').click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Photo principale' })).toContainText('La cuisine');
  await page.reload();
  await expect(page.getByRole('listitem').filter({ hasText: 'Photo principale' })).toContainText('La cuisine');
  await page.goto('/#apercu');
  await expect(page.locator('.site-cover img')).toHaveAttribute('alt', 'La cuisine');
  await expect(page.locator('.site figure')).toHaveCount(4);
  await expect(page.locator('.site figure img').first()).toHaveAttribute('alt', 'La pièce de vie');
});

test('the first window lights up once the first preview is complete', async ({ page }) => {
  await page.goto('/#commune');
  await page.getByRole('textbox').fill('Exempleville');
  await page.goto('/#personnes');
  await page.getByRole('textbox').fill('4');
  await keepStyle(page);
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'Maison : 0 fenêtre allumée sur 5' })).toBeVisible();
  await addPhotos(page);
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'Maison : 1 fenêtre allumée sur 5' })).toBeVisible();
  await expect(page.getByText('Il reste 4 étapes avant l’ouverture de votre site.')).toBeVisible();
  await page.getByRole('link', { name: 'Voir l’aperçu de votre site' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Le Gîte Martin' })).toBeVisible();
});

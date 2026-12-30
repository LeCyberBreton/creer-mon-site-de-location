import { expect, type Page, test } from '@playwright/test';
import { arrivalOf, MOODS, SCENES, scenesFor } from '../../src/arrivals';
import { createBackup, createKey, openBackup } from '../../src/backup';
import { EMPTY } from '../../src/project';
import { CRITERIA } from '../../src/styles';

const button = (page: Page, name: string) => page.getByRole('button', { name });
const title = (page: Page) => page.getByRole('heading', { level: 1 });
const arrival = (page: Page) => page.getByRole('dialog', { name: 'L’arrivée sur votre site' });

async function keepStyle(page: Page) {
  await page.goto('/#style-lieu');
  await page.getByRole('radio', { name: 'Montagne' }).check();
  await page.goto('/#proposition-1');
  await button(page, 'Garder ce style').click();
  await expect(title(page)).toHaveText('Votre site');
}

async function choose(page: Page, scene: string, mood: string) {
  await page.goto('/#arrivee');
  await page.getByRole('radio', { name: scene }).check();
  await button(page, 'Valider').click();
  await expect(title(page)).toHaveText('Quelle ambiance ?');
  await page.getByRole('radio', { name: mood }).check();
  await button(page, 'Valider').click();
}

test('every place has its landscape, and the owner’s photos need photos', () => {
  const content = { project: EMPTY, photos: {}, voice: undefined };
  for (const { value } of CRITERIA[0]!.choices) {
    const { scenes, suggested } = scenesFor({ ...content, project: { ...EMPTY, place: value } });
    expect(suggested, value).not.toBe('');
    expect(scenes[0]?.value).toBe(suggested);
    expect(scenes).toHaveLength(SCENES.length - 1);
  }
  expect(scenesFor(content).suggested).toBe('');
  const photo = { id: 'a', width: 1, height: 1, bytes: new ArrayBuffer(1) };
  expect(scenesFor({ ...content, photos: { living: photo, kitchen: photo } }).scenes).toHaveLength(SCENES.length);
});

test('the arrival plays by itself for three seconds, then once only', async ({ page }) => {
  await keepStyle(page);
  await expect(arrival(page)).toHaveCount(0);
  await page.getByRole('link', { name: 'Choisir une arrivée animée' }).click();
  await button(page, 'Valider').click();
  await expect(page.getByRole('alert')).toContainText('touchez une réponse');
  await expect(page.getByRole('radio').first()).toHaveAccessibleName(/Les sapins et le lac.*Proposée/);
  await choose(page, 'Les sapins et le lac', 'Joyeuse');
  await expect(arrival(page)).toBeVisible();
  await expect(arrival(page)).toContainText('Paysage dessiné');
  await expect(arrival(page)).toHaveClass(/playing/);
  const start = Date.now();
  await expect(arrival(page)).toHaveCount(0);
  expect(Date.now() - start).toBeLessThan(4000);
  // The site is what shows then: at the top of the screen, or as high as a short page allows.
  const { top, left } = await page.locator('.site').evaluate((e) => ({
    top: Math.round(e.getBoundingClientRect().top),
    left: Math.round(document.documentElement.scrollHeight - innerHeight - scrollY),
  }));
  expect(Math.min(Math.abs(top), left)).toBeLessThanOrEqual(1);

  await page.goto('/#');
  await page.getByRole('link', { name: 'Voir l’aperçu de votre site' }).click();
  await expect(title(page)).toHaveText('Votre site');
  await expect(arrival(page)).toHaveCount(0);
  await button(page, 'Revoir l’arrivée').click();
  await expect(arrival(page)).toBeVisible();
});

test('a phone gets the upright film, a computer the wide one, never both', async ({ page }) => {
  const films: string[] = [];
  page.on('request', (request) => {
    const film = /assets\/([a-z]+(?:-wide)?)-[\w-]{8}\.mp4/.exec(request.url());
    if (film) films.push(film[1] ?? '');
  });
  await keepStyle(page);
  const landscapes = SCENES.filter(({ value }) => value !== 'photos' && value !== 'none');
  for (const { value, name } of landscapes) {
    for (const [width, height, film] of [[412, 839, value], [1440, 900, `${value}-wide`]] as const) {
      films.length = 0;
      await page.setViewportSize({ width, height });
      // Opens the application again: the arrival plays once by itself.
      await choose(page, name, 'Joyeuse');
      await expect(arrival(page)).toHaveClass(/playing/);
      expect(await page.locator('.landscape video').evaluate((v: HTMLVideoElement) => v.videoWidth > v.videoHeight)).toBe(width > height);
      expect(films).toEqual([film]);
      await button(page, 'Passer').click();
      await expect(arrival(page)).toHaveCount(0);
    }
  }
});

test('a tap or the escape key ends the arrival at once', async ({ page }) => {
  await keepStyle(page);
  await choose(page, 'La mer et la plage', 'Douce');
  await expect(arrival(page)).toBeVisible();
  await arrival(page).click({ position: { x: 100, y: 400 } });
  await expect(arrival(page)).toHaveCount(0);
  await button(page, 'Revoir l’arrivée').click();
  await button(page, 'Passer').click();
  await expect(arrival(page)).toHaveCount(0);
  await button(page, 'Revoir l’arrivée').click();
  await expect(arrival(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(arrival(page)).toHaveCount(0);
});

test('no movement for those who ask for none', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await keepStyle(page);
  await page.goto('/#arrivee');
  await expect(page.getByText('Votre appareil demande moins de mouvement')).toBeVisible();
  await choose(page, 'La rue au crépuscule', 'Spectaculaire');
  await expect(title(page)).toHaveText('Votre site');
  await expect(arrival(page)).toHaveCount(0);
  await expect(button(page, 'Revoir l’arrivée')).toHaveCount(0);
});

test('without the film, the site is shown all the same', async ({ page }) => {
  await page.route('**/*.mp4', (route) => route.abort());
  await keepStyle(page);
  await choose(page, 'La neige et le chalet', 'Spectaculaire');
  await expect(title(page)).toHaveText('Votre site');
  await expect(arrival(page)).toHaveCount(0);
});

test('the site can open without any animation', async ({ page }) => {
  await keepStyle(page);
  await page.goto('/#arrivee');
  await page.getByRole('radio', { name: 'Aucune animation' }).check();
  await button(page, 'Valider').click();
  await expect(title(page)).toHaveText('Votre site');
  await expect(arrival(page)).toHaveCount(0);
  await page.goto('/#');
  await expect(page.getByText('Sans animation.')).toBeVisible();
});

test('a backup keeps the arrival, and drops the ones this version does not know', async () => {
  const key = createKey();
  const saved = async (arrival: string, mood: string) => {
    const project = { ...EMPTY, commune: 'Exempleville', arrival, mood };
    return openBackup(await createBackup({ project, photos: {}, voice: undefined }, key, new Date()), key);
  };
  for (const { value } of SCENES) {
    for (const mood of MOODS) {
      const { content, ignored } = await saved(value, mood.value);
      expect(ignored).toBe(false);
      expect(content.project).toMatchObject({ arrival: value, mood: mood.value });
    }
  }
  const { content, ignored } = await saved('moon', 'mars');
  expect(ignored).toBe(true);
  expect(content.project).toMatchObject({ arrival: 'none', mood: '' });
  expect(arrivalOf(content.project)).toBeUndefined();
});

test('after an arrival, the photo fills the screen and the name shows on it, in every shape', async ({ page }) => {
  await page.goto('/#photo-sejour');
  const picture = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 400, height: 300 });
    canvas.getContext('2d')?.fillRect(0, 0, 400, 300);
    return canvas.toDataURL('image/png').split(',')[1] ?? '';
  });
  const choosing = page.waitForEvent('filechooser');
  await button(page, 'Choisir').click();
  await (await choosing).setFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(picture, 'base64') });
  await button(page, 'Non, garder').click();
  await expect(page.getByText('1 sur 5')).toBeVisible();
  await page.goto('/#nom');
  await page.getByRole('textbox').fill('La Ferme des Trois Extraordinaires Marronniers');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await choose(page, 'La mer et la plage', 'Douce');
  for (const n of [1, 2, 3, 4, 5, 6]) {
    await page.goto(`/#proposition-${n}`);
    await expect(page).toHaveTitle(`Proposition ${n} : Mon site`);
    await expect(page.locator('.site-cover img')).toBeVisible();
    for (const [width, height, size] of [[412, 839, '100%'], [320, 640, '200%'], [768, 1024, '100%'], [1440, 900, '100%']] as const) {
      await page.setViewportSize({ width, height });
      const found = await page.evaluate((s) => {
        document.documentElement.style.fontSize = s;
        const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        const [header, photo, name, facts] = ['.site header', '.site-cover img', '.site h2', '.site-title'].map(box);
        const below = document.querySelector('.action')!.getBoundingClientRect().height;
        const words = document.querySelector('.site-title')!;
        return {
          fills: photo!.height >= Math.min(innerHeight - below, 960) - 1 && photo!.width >= innerWidth - 16,
          inside: name!.top >= header!.top && facts!.bottom <= header!.bottom + 1,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          colour: getComputedStyle(words.querySelector('h2')!).color,
        };
      }, size);
      expect(found, `proposal ${n}, ${width} pixels`).toEqual({ fills: true, inside: true, overflow: 0, colour: 'rgb(255, 255, 255)' });
    }
    await page.evaluate(() => (document.documentElement.style.fontSize = ''));
    await page.setViewportSize({ width: 412, height: 839 });
  }
  // The small pictures stay as they were, to compare the shapes.
  await page.goto('/#propositions');
  await expect(page.locator('.mini')).toHaveCount(3);
  await expect(page.locator('.mini .site-full')).toHaveCount(0);
});

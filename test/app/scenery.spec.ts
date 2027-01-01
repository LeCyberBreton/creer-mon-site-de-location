import { expect, type Page, test } from '@playwright/test';
import { EMPTY } from '../../src/project';
import { CRITERIA, proposals, SCENIC, UNKNOWN } from '../../src/styles';

const button = (page: Page, name: string) => page.getByRole('button', { name });
const title = (page: Page) => page.getByRole('heading', { level: 1 });
const site = (page: Page) => page.locator('.site');

// Each page, and a place that is given it first.
const PAGES = [
  { name: 'Vagues', place: 'Bord de mer' },
  { name: 'Sommets', place: 'Montagne' },
  { name: 'Flocons', place: 'Station de ski' },
  { name: 'Prairie', place: 'Campagne' },
  { name: 'Lumières', place: 'Ville' },
];

// A white photo is the hardest one to write on.
async function fill(page: Page, { photos = 5, stays = 'Je ne sais pas', made = PAGES[0] } = {}) {
  for (const [hash, value] of [['#commune', 'Exempleville'], ['#nom', 'La Maison Martin'], ['#personnes', '4'], ['#message-texte', 'Bienvenue chez nous. Posez vos valises, et prenez le temps de regarder dehors.']] as const) {
    await page.goto(`/${hash}`);
    await page.getByRole('textbox').fill(value);
  }
  const picture = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 400, height: 300 });
    const drawing = canvas.getContext('2d');
    if (drawing) drawing.fillStyle = '#fff';
    drawing?.fillRect(0, 0, 400, 300);
    return canvas.toDataURL('image/png').split(',')[1] ?? '';
  });
  for (const [i, view] of ['sejour', 'chambre', 'cuisine', 'eau', 'exterieur'].slice(0, photos).entries()) {
    await page.goto(`/#photo-${view}`);
    const choosing = page.waitForEvent('filechooser');
    await button(page, 'Choisir').click();
    await (await choosing).setFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(picture, 'base64') });
    await button(page, 'Non, garder').click();
    await expect(page.getByText(`${i + 1} sur 5`)).toBeVisible();
  }
  await page.goto('/#style-sejours');
  await page.getByRole('checkbox', { name: stays }).check();
  await page.goto('/#style-lieu');
  await page.getByRole('radio', { name: made?.place ?? '', exact: true }).check();
  await page.goto('/#proposition-1');
  await expect(title(page)).toHaveText(`${made?.name}, version colorée`);
  await button(page, 'Garder ce style').click();
  await expect(title(page)).toHaveText('Votre site');
}

// The contrast of each text with the lightest or darkest points under it. The
// few brightest threads of light are left out: they are thinner than a letter.
async function weakest(page: Page): Promise<{ text: string; contrast: number }[]> {
  const found: { text: string; contrast: number }[] = [];
  const texts = site(page).locator('h2, .site-facts span, h3, blockquote, figcaption, .site-name, dt, dd, .site-drawn');
  for (const text of await texts.all()) {
    await text.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    // Two drawings later, the scenery has followed.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
    const colour = await text.evaluate((e: HTMLElement) => {
      const { color } = getComputedStyle(e);
      e.dataset.was = e.style.color;
      e.style.color = 'transparent';
      return color;
    });
    // The words alone, without the room around them.
    const box = await text.evaluate((e) => {
      const words = document.createRange();
      words.selectNodeContents(e);
      const { x, y, width, height } = words.getBoundingClientRect();
      return { x, y, width, height };
    });
    const shot = (await page.screenshot({ clip: box, scale: 'css' })).toString('base64');
    found.push(
      await text.evaluate(
        async (e: HTMLElement, { shot, colour }) => {
          e.style.color = e.dataset.was ?? '';
          const picture = await createImageBitmap(new Blob([Uint8Array.from(atob(shot), (c) => c.charCodeAt(0))]));
          const canvas = Object.assign(document.createElement('canvas'), { width: picture.width, height: picture.height });
          const drawing = canvas.getContext('2d');
          if (!drawing) throw new Error('no canvas');
          drawing.drawImage(picture, 0, 0);
          const light = (rgb: number[]) => {
            const [r = 0, g = 0, b = 0] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const ink = light((colour.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number));
          const { data } = drawing.getImageData(0, 0, canvas.width, canvas.height);
          const all: number[] = [];
          for (let i = 0; i < data.length; i += 4) {
            const under = light([data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0]);
            all.push((Math.max(ink, under) + 0.05) / (Math.min(ink, under) + 0.05));
          }
          all.sort((a, b) => a - b);
          return { text: e.innerText, contrast: all[Math.floor(all.length * 0.02)] ?? 0 };
        },
        { shot, colour },
      ),
    );
  }
  return found;
}

test('the page made for the place is proposed first, and only there', () => {
  for (const place of [...CRITERIA[0]!.choices.map((c) => c.value), UNKNOWN]) {
    for (const character of ['', 'old', 'unusual']) {
      const shapes = proposals({ ...EMPTY, place, character }).map((d) => d.shape);
      const made = Object.keys(SCENIC).filter((shape) => SCENIC[shape]?.places.includes(place));
      expect(shapes.filter((shape) => shape in SCENIC)).toEqual(made);
      if (made.length) expect(shapes[0]).toBe(made[0]);
    }
  }
});

test('the scenery moves, stops when asked, and says that it is drawn', async ({ page }) => {
  await fill(page, { photos: 1 });
  await expect(site(page)).toHaveClass(/painted/);
  await expect(page.getByText('Décor dessiné')).toBeVisible();
  const look = async () => (await page.locator('.scenery canvas').screenshot()).toString('base64');
  await button(page, 'Arrêter l’animation du décor').click();
  await expect(button(page, 'Animer le décor')).toBeVisible();
  await page.evaluate(() => scrollTo(0, 500));
  await page.waitForTimeout(300);
  const still = await look();
  await page.waitForTimeout(500);
  expect(await look()).toBe(still);
  await button(page, 'Animer le décor').evaluate((e: HTMLElement) => e.click());
  await page.waitForTimeout(700);
  expect(await look()).not.toBe(still);
});

test('nothing moves for those who asked their device for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await fill(page, { photos: 2 });
  await expect(site(page)).toHaveClass(/still/);
  await expect(button(page, 'Animer le décor')).toBeVisible();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

// How much of the frost is left, in the middle of the window.
const frost = (page: Page) =>
  page.locator('.pane canvas').evaluate((e: HTMLCanvasElement) => {
    const { data } = e.getContext('2d')!.getImageData(Math.round(e.width * 0.4), Math.round(e.height * 0.4), 60, 60);
    return data.reduce((sum, v, i) => sum + (i % 4 === 3 ? v : 0), 0) / (60 * 60 * 255);
  });

test('the frost on the window melts, and the photo is there from the start', async ({ page }) => {
  await fill(page, { photos: 3, made: PAGES[2] });
  // A screen reader meets the photo, never the frost.
  await expect(page.locator('.pane img')).toHaveAttribute('alt', /./);
  await expect(page.locator('.pane canvas')).toHaveAttribute('aria-hidden', 'true');
  await expect.poll(() => frost(page)).toBeGreaterThan(0.5);
  await page.locator('.pane').scrollIntoViewIfNeeded();
  await page.locator('.pane').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await expect.poll(() => frost(page), { timeout: 15_000 }).toBeLessThan(0.05);
});

test('the frost is wiped under the finger', async ({ page }) => {
  // It does not melt by itself here.
  await page.addInitScript(() => (window.IntersectionObserver = class { observe() {} disconnect() {} } as unknown as typeof IntersectionObserver));
  await fill(page, { photos: 3, made: PAGES[2] });
  await expect.poll(() => frost(page)).toBeGreaterThan(0.5);
  await page.locator('.pane').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  const { x, y, width, height } = (await page.locator('.pane').boundingBox())!;
  await page.mouse.move(x + width * 0.2, y + height * 0.45);
  await page.mouse.down();
  await page.mouse.move(x + width * 0.8, y + height * 0.45, { steps: 12 });
  await page.mouse.up();
  expect(await frost(page)).toBeLessThan(0.3);
});

test('without motion, there is no frost over the photo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await fill(page, { photos: 3, made: PAGES[2] });
  await page.waitForTimeout(300);
  expect(await frost(page)).toBe(0);
});

// Under an opaque bar, Chromium leaves out the top of the scenery.
test('the bar of the main button hides nothing else of the scenery', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await fill(page, { photos: 3 });
  for (const part of [0.4, 0.6, 0.8]) {
    await page.evaluate((p) => scrollTo(0, document.documentElement.scrollHeight * p), part);
    await page.waitForTimeout(300);
    const top = async () => {
      const shot = (await page.screenshot({ scale: 'css' })).toString('base64');
      return page.evaluate(async (data) => {
        const picture = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))]));
        const canvas = Object.assign(document.createElement('canvas'), { width: 12, height: 200 });
        const drawing = canvas.getContext('2d');
        drawing?.drawImage(picture, 0, 0);
        return [...(drawing?.getImageData(0, 0, 12, 200).data ?? [])];
      }, shot);
    };
    const [covered, hide] = [await top(), page.locator('.action')];
    await hide.evaluate((e: HTMLElement) => (e.style.visibility = 'hidden'));
    await page.waitForTimeout(100);
    const free = await top();
    await hide.evaluate((e: HTMLElement) => (e.style.visibility = ''));
    const apart = covered.reduce((sum, v, i) => sum + Math.abs(v - (free[i] ?? 0)), 0) / covered.length;
    expect(apart, `at ${part}`).toBeLessThan(2);
  }
});

for (const made of PAGES) {
  for (const stays of ['En famille', 'En couple']) {
    test(`every word can be read over the scenery, in every version: ${made.name}, ${stays}`, async ({ page }) => {
      test.slow();
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await fill(page, { stays, made });
      await expect(site(page)).toHaveClass(/painted/);
      for (const settings of [[], ['Fond sombre'], ['Plus de couleur'], ['Fond sombre']]) {
        await page.goto('/#reglages');
        for (const name of settings) await page.getByRole('checkbox', { name }).click();
        await page.goto('/#apercu');
        await expect(title(page)).toHaveText('Votre site');
        for (const { text, contrast } of await weakest(page)) {
          expect.soft(contrast, `${text} (${settings.join()})`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
  }

  test(`without the drawing, the same words are read on plain colours: ${made.name}`, async ({ page }) => {
    await page.addInitScript(() => {
      const ask = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
        return kind === 'webgl' ? null : Reflect.apply(ask, this, [kind, ...rest]);
      } as typeof ask;
    });
    await fill(page, { made });
    await expect(site(page)).not.toHaveClass(/painted/);
    await expect(button(page, 'Arrêter l’animation du décor')).toHaveCount(0);
    for (const { text, contrast } of await weakest(page)) expect.soft(contrast, text).toBeGreaterThanOrEqual(4.5);
  });

  test(`the page fits every screen, with every setting: ${made.name}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await fill(page, { made });
    await page.goto('/#nom');
    await page.getByRole('textbox').fill('La Ferme des Trois Extraordinaires Marronniers');
    for (const larger of [false, true]) {
      await page.goto('/#reglages');
      if (larger) for (const name of ['Grandes photos', 'Grand texte']) await page.getByRole('checkbox', { name }).check();
      for (const [width, size] of [[320, '200%'], [412, '100%'], [768, '100%'], [1440, '100%']] as const) {
        await page.setViewportSize({ width, height: 840 });
        await page.evaluate((s) => (document.documentElement.style.fontSize = s), size);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(over, `${width} pixels`).toBeLessThanOrEqual(0);
        if (larger) expect((await site(page).locator('figure img').nth(1).boundingBox())?.width).toBe(width);
      }
      await page.evaluate(() => (document.documentElement.style.fontSize = ''));
    }
    // The button of the application stays above the page.
    const free = await page.locator('.action button').last().evaluate((e) => {
      const { left, top, width, height } = e.getBoundingClientRect();
      return document.elementFromPoint(left + width / 2, top + height / 2) === e;
    });
    expect(free).toBe(true);
  });
}

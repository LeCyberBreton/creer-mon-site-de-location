import { expect, type Page, test } from '@playwright/test';
import { createBackup, createKey, openBackup } from '../../src/backup';
import { EMPTY } from '../../src/project';
import { CRITERIA, DESIGNS, findDesign, PALETTES, proposals, SCENIC, UNKNOWN } from '../../src/styles';

const button = (page: Page, name: string) => page.getByRole('button', { name });
const title = (page: Page) => page.getByRole('heading', { level: 1 });

// WCAG 2.2: relative luminance, then contrast between two colours.
function luminance(colour: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = parseInt(colour.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [low = 0, high = 0] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

// The quiet text of "site.css": three quarters of ink.
const mix = (ink: string, paper: string) =>
  `#${[1, 3, 5]
    .map((i) => Math.round(parseInt(ink.slice(i, i + 2), 16) * 0.75 + parseInt(paper.slice(i, i + 2), 16) * 0.25))
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('')}`;

test('every combination of colours can be read', () => {
  // Six shapes everywhere, and a page with a moving scenery for some places.
  const scenic = Object.values(SCENIC).flatMap(({ places }) => places);
  expect(DESIGNS).toHaveLength(12 * 4 * 6 + scenic.length * 4);
  for (const { id, colours } of DESIGNS) {
    const { paper, surface, ink, accent, on } = colours;
    const soft = mix(ink, paper);
    for (const [text, under] of [[ink, paper], [ink, surface], [soft, paper], [soft, surface], [accent, paper], [accent, surface], [on, accent]] as const) {
      expect(contrast(text, under), `${id}: ${text} on ${under}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('every answer has its drawing, and every place its own colours', async ({ page }) => {
  for (const { hash, choices } of CRITERIA) {
    await page.goto(`/${hash}`);
    await expect(page.locator('.choice path[d]')).toHaveCount(choices.length + 1);
  }
  const accents = Object.values(PALETTES).map(({ vivid }) => vivid.accent);
  expect(new Set(accents).size).toBe(accents.length);
});

test('the same answers give the same proposals, all different', () => {
  const places = [...CRITERIA[0]!.choices.map((c) => c.value), UNKNOWN];
  const characters = [...CRITERIA[1]!.choices.map((c) => c.value), UNKNOWN];
  for (const place of places) {
    for (const character of characters) {
      const project = { ...EMPTY, place, character };
      const found = proposals(project);
      expect(found.map((d) => d.id)).toEqual(proposals({ ...project }).map((d) => d.id));
      expect(new Set(found.map((d) => d.name)).size).toBe(6);
      for (const three of [found.slice(0, 3), found.slice(3)]) {
        expect(new Set(three.map((d) => d.shape)).size).toBe(3);
        expect(new Set(three.map((d) => d.colours)).size).toBe(3);
      }
    }
  }
});

test('three questions, three proposals, one is kept', async ({ page }) => {
  for (const [hash, value] of [['#commune', 'Exempleville'], ['#nom', 'Le Gîte Martin'], ['#personnes', '4']] as const) {
    await page.goto(`/${hash}`);
    await expect(page.getByRole('textbox')).toHaveValue('');
    await page.getByRole('textbox').fill(value);
  }
  await page.goto('/#style-lieu');
  await button(page, 'Valider').click();
  await expect(page.getByRole('alert')).toContainText('touchez une réponse');
  await page.getByRole('radio', { name: 'Bord de mer' }).check();
  await button(page, 'Valider').click();
  await expect(title(page)).toHaveText('Quel est son caractère ?');
  await expect(title(page)).toBeFocused();
  await page.getByRole('radio', { name: 'Je ne sais pas' }).check();
  await button(page, 'Valider').click();

  for (const name of ['En famille', 'En couple', 'Culture']) await page.getByRole('checkbox', { name }).check();
  await page.getByRole('checkbox', { name: 'Détente' }).click();
  await expect(page.getByRole('alert')).toContainText('Trois réponses au plus');
  await expect(page.getByRole('checkbox', { name: 'Détente' })).not.toBeChecked();
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(3);
  await page.getByRole('checkbox', { name: 'Je ne sais pas' }).check();
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Je ne sais pas' })).toBeChecked();
  await button(page, 'Valider').click();

  await expect(page.locator('.mini')).toHaveCount(3);
  await page.getByRole('link', { name: 'En voir trois autres' }).click();
  await expect(title(page)).toHaveText('Trois autres propositions');
  await page.getByRole('link', { name: 'Voir en grand' }).first().click();
  await expect(page.getByRole('heading', { level: 2, name: 'Le Gîte Martin' })).toBeVisible();
  const name = await title(page).innerText();
  await expect(page.locator('.site')).not.toContainText('mer');
  await button(page, 'Garder ce style').click();
  await expect(title(page)).toHaveText('Votre site');
  await page.goto('/');
  await expect(page.getByText(`${name}.`)).toBeVisible();
  await page.reload();
  await expect(page.getByText(`${name}.`)).toBeVisible();

  // Another answer changes the proposals, not the style already kept.
  await page.goto('/#style-lieu');
  await page.getByRole('radio', { name: 'Montagne' }).check();
  await page.goto('/#propositions');
  await expect(page.getByText(`Votre style actuel : ${name}.`)).toBeVisible();
});

test('a text that looks like code stays a text', async ({ page }) => {
  await page.goto('/#nom');
  await page.getByRole('textbox').fill('<h2 style="color:red">Gîte</h2>');
  await page.goto('/#proposition-1');
  await expect(page.locator('.site h2')).toHaveText('<h2 style="color:red">Gîte</h2>');
});

test('no shape overflows a narrow screen with text at 200 %', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/#nom');
  await page.getByRole('textbox').fill('La Ferme des Trois Extraordinaires Marronniers');
  for (const n of [1, 2, 3, 4, 5, 6]) {
    await page.goto(`/#proposition-${n}`);
    await expect(page).toHaveTitle(`Proposition ${n} : Mon site`);
    await expect(page.locator('.site')).toBeVisible();
    await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `proposal ${n}`).toBeLessThanOrEqual(0);
  }
});

test('every shape fits a tablet and a computer', async ({ page }) => {
  for (const n of [1, 2, 3, 4, 5, 6]) {
    await page.goto(`/#proposition-${n}`);
    await expect(page).toHaveTitle(`Proposition ${n} : Mon site`);
    await expect(page.locator('.site')).toBeVisible();
    for (const width of [768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const [site, screen] = await page.evaluate(() => [
        document.querySelector('.site')?.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      expect(site, `proposal ${n}, ${width} pixels`).toBeLessThanOrEqual(screen ?? 0);
    }
  }
});

test('the photo never hides the name, even in the small pictures', async ({ page }) => {
  await page.goto('/#nom');
  await page.getByRole('textbox').fill('Le Gîte Martin');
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
  // The title of the page tells that the screen before is gone.
  for (const [hash, name] of [['#propositions', 'Trois propositions'], ['#propositions-2', 'Trois autres propositions']] as const) {
    await page.goto(`/${hash}`);
    await expect(page).toHaveTitle(`${name} : Mon site`);
    await expect(page.locator('.mini img')).toHaveCount(3);
    const hidden = await page.locator('.mini').evaluateAll((all) =>
      all
        .filter((mini) => {
          const name = mini.querySelector('h2')?.getBoundingClientRect();
          return !name || name.bottom > mini.getBoundingClientRect().bottom;
        })
        .map((mini) => mini.querySelector('.site')?.className),
    );
    expect(hidden).toEqual([]);
  }
  for (const n of [1, 2, 3, 4, 5, 6]) {
    await page.goto(`/#proposition-${n}`);
    await expect(page).toHaveTitle(`Proposition ${n} : Mon site`);
    await expect(page.locator('.site-cover img')).toBeVisible();
    const shown = await page.locator('.site h2').evaluate((name) => {
      name.scrollIntoView({ block: 'center' });
      const { left, top, height } = name.getBoundingClientRect();
      return document.elementFromPoint(left + 20, top + height / 2) === name;
    });
    expect(shown, `proposal ${n}`).toBe(true);
  }
});

test('the name written on a photo can be read, even on a white one', async ({ page }) => {
  await page.goto('/#style-caractere');
  await page.getByRole('radio', { name: 'Ancien' }).check();
  await page.goto('/#proposition-1');
  for (const width of [412, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const { shade, above, size } = await page.locator('.site-title').evaluate((e) => {
      e.parentElement?.classList.remove('no-cover');
      const { backgroundImage, paddingTop } = getComputedStyle(e);
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      return { shade: backgroundImage, above: parseFloat(paddingTop), size: rem };
    });
    // From nothing to dark, and dark before the first word.
    const [, start = 0] = /, [\d.]+\) ([\d.]+)px/.exec(shade) ?? [];
    expect(Number(start)).toBeGreaterThan(size);
    expect(Number(start)).toBeLessThanOrEqual(above);
    const layers = [...shade.matchAll(/rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/g)].slice(1);
    expect(layers).toHaveLength(2);
    for (const [, r, g, b, alpha] of layers) {
      const over = [r, g, b].map((c) => Math.round(Number(c) * Number(alpha) + 255 * (1 - Number(alpha))));
      const colour = `#${over.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
      expect(contrast('#ffffff', colour)).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('a style unknown to this version becomes neutral, and says so', async ({ page }) => {
  const key = createKey();
  const project = { ...EMPTY, commune: 'Exempleville', place: 'moon', stays: 'family,mars', design: 'moon-light-old', settings: 'photos,mars' };
  const file = await createBackup({ project, photos: {}, voice: undefined }, key, new Date());
  const { content, ignored } = await openBackup(file, key);
  expect(ignored).toBe(true);
  expect(content.project).toMatchObject({ commune: 'Exempleville', place: UNKNOWN, character: '', stays: 'family', settings: 'photos' });
  expect(findDesign(content.project.design)).toBeDefined();

  await page.goto('/#restauration');
  const choosing = page.waitForEvent('filechooser');
  await button(page, 'Choisir le fichier').click();
  await (await choosing).setFiles({ name: 'a.monsite', mimeType: 'application/octet-stream', buffer: Buffer.from(file) });
  await page.getByRole('textbox').fill(key);
  await button(page, 'Ouvrir la sauvegarde').click();
  await expect(page.getByText('Un style neutre le remplace')).toBeVisible();
});

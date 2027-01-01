import { expect, test } from '@playwright/test';
import { remaining } from '../../src/steps.ts';

const QUESTION = 'Dans quelle commune est votre location ?';

test('the first question can be answered, found again and left with "back"', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Commencer le premier aperçu' }).click();
  await expect(page.getByRole('heading', { level: 1, name: QUESTION })).toBeFocused();
  await expect(page).toHaveTitle(/commune/);

  await page.getByLabel(QUESTION).fill('  Exempleville ');
  await page.getByRole('button', { name: 'Valider la commune' }).click();
  await expect(page.getByLabel('Quel est le nom de votre location ?')).toBeVisible();

  await page.goto('/');
  await page.getByRole('link', { name: 'Modifier la commune' }).click();
  await expect(page.getByLabel(QUESTION)).toHaveValue('Exempleville');
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Créer mon site de location' })).toBeVisible();
});

test('the three answers follow each other, then one can be changed alone', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Commencer le premier aperçu' }).click();
  await page.getByRole('textbox').fill('Exempleville');
  await page.getByRole('button', { name: 'Valider la commune' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await page.getByLabel('Quel est le nom de votre location ?').fill('Le Gîte Martin');
  await page.goto('/');
  await page.getByRole('button', { name: 'Continuer le premier aperçu' }).click();
  await page.getByRole('link', { name: 'Retour' }).click();
  await expect(page.getByRole('textbox')).toHaveValue('Le Gîte Martin');
  await page.getByRole('button', { name: 'Valider le nom' }).click();

  const guests = page.getByLabel('Combien de personnes peuvent y dormir ?');
  for (const wrong of ['', '0', 'quatre', '-1', '100']) {
    await guests.fill(wrong);
    await page.getByRole('button', { name: 'Valider le nombre' }).click();
    await expect(page.getByRole('alert')).toContainText('un nombre en chiffres');
  }
  await guests.fill(' 4 ');
  await page.getByRole('button', { name: 'Valider le nombre' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Personnes : 4' })).toBeVisible();

  await page.getByRole('link', { name: 'Modifier la commune' }).click();
  await page.getByRole('textbox').fill('Autreville');
  await page.getByRole('button', { name: 'Valider la commune' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Commune : Autreville' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ajouter vos photos' })).toBeVisible();
});

test('the top of the site follows each answer', async ({ page }) => {
  await page.goto('/#commune');
  const live = page.locator('.live');
  await expect(live).toContainText('Votre commune');
  await page.getByRole('textbox').fill('Exempleville');
  await expect(live).toContainText('Exempleville');
  await page.getByRole('button', { name: 'Valider la commune' }).click();
  await expect(page.getByText('Question 2 sur 3')).toBeVisible();
  await page.getByRole('textbox').fill('Le Gîte Martin');
  await expect(live).toContainText('Le Gîte Martin');
  // Only a picture: nothing in it can be reached.
  await expect(live.getByRole('paragraph')).toHaveCount(0);
});

test('two buttons change the number of people', async ({ page }) => {
  await page.goto('/#personnes');
  const guests = page.getByLabel('Combien de personnes peuvent y dormir ?');
  const fewer = page.getByRole('button', { name: 'Une personne de moins' });
  const more = page.getByRole('button', { name: 'Une personne de plus' });
  await more.click();
  await expect(guests).toHaveValue('2');
  await more.click();
  await expect(guests).toHaveValue('3');
  await expect(page.locator('.live')).toContainText('Jusqu’à 3 personnes');
  for (const value of ['2', '1', '1']) {
    await fewer.click();
    await expect(guests).toHaveValue(value);
  }
  await expect(page.locator('.live')).toContainText('Jusqu’à 1 personne');
  await guests.fill('99');
  await more.click();
  await expect(guests).toHaveValue('99');
});

test('with the keyboard open, the answer and the button stay in sight', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 480 });
  for (const path of ['/#commune', '/#nom', '/#personnes']) {
    await page.goto('about:blank');
    await page.goto(path);
    await page.getByRole('textbox').focus();
    await expect(page.getByRole('textbox')).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Valider' })).toBeInViewport({ ratio: 1 });
  }
});

test('an empty answer explains what to do', async ({ page }) => {
  await page.goto('/#commune');
  await page.getByRole('button', { name: 'Valider la commune' }).click();
  await expect(page.getByRole('alert')).toHaveText('Pour continuer, écrivez le nom de la commune.');
  await expect(page.getByLabel(QUESTION)).toBeFocused();
});

test('the main button is at the same place on every screen', async ({ page }) => {
  const bottoms: number[] = [];
  for (const path of ['/', '/#commune', '/#nom', '/#personnes', '/#photos', '/#style-lieu', '/#propositions', '/#proposition-1', '/#apercu', '/#message', '/#message-texte', '/#photo-sejour', '/#sauvegarde', '/#restauration']) {
    // A new page each time: the button of the screen that goes away is not measured.
    await page.goto('about:blank');
    await page.goto(path);
    const box = await page.locator('.action').boundingBox();
    if (!box) throw new Error('no main button');
    bottoms.push(Math.round(box.y + box.height));
    await expect(page.locator('button:not(.quiet)')).toHaveCount(1);
  }
  expect(bottoms[0]).toBe(page.viewportSize()?.height);
  expect(bottoms[1]).toBe(bottoms[0]);
});

test('the number of steps left is written in words', () => {
  expect([0, 4, 5].map(remaining)).toEqual([
    'Il reste 5 étapes avant l’ouverture de votre site.',
    'Il reste une étape avant l’ouverture de votre site.',
    'Votre site est ouvert.',
  ]);
});

test('the main button hides nothing when the text is enlarged', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ['/', '/#commune', '/#nom', '/#personnes', '/#photos', '/#style-lieu', '/#propositions', '/#proposition-1', '/#message', '/#message-texte', '/#photo-sejour', '/#sauvegarde', '/#restauration']) {
    await page.goto('about:blank');
    await page.goto(path);
    await expect(page.locator('.action')).toBeVisible();
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    const title = await page.locator('h1').boundingBox();
    const action = await page.locator('.action').boundingBox();
    if (!title || !action) throw new Error('missing title or button');
    expect(action.y).toBeGreaterThanOrEqual(title.y + title.height);
    expect(await page.locator('.action').evaluate((e) => getComputedStyle(e).position)).toBe('static');
  }
});

test('a new screen never takes the focus away from the answer', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Commencer le premier aperçu' }).waitFor();
  // Touches the field as soon as it exists, faster than anyone could.
  await page.evaluate(() => {
    new MutationObserver((_, observer) => {
      const field = document.getElementById('commune');
      if (!field) return;
      observer.disconnect();
      field.focus();
    }).observe(document.body, { childList: true, subtree: true });
    location.hash = '#commune';
  });
  await expect(page.getByLabel(QUESTION)).toBeVisible();
  await page.waitForTimeout(300);
  await expect(page.getByLabel(QUESTION)).toBeFocused();
});

test('a screen asked for while the page is opening is not lost', async ({ page }) => {
  // The title is written during the first drawing, just before the page listens.
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (!document.querySelector('title')) return;
      if (document.readyState === 'loading') return;
      observer.disconnect();
      location.hash = '#restauration';
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Choisir le fichier' })).toBeVisible();
});

test('a file is chosen with the main button only', async ({ page }) => {
  for (const path of ['/#restauration', '/#photo-sejour']) {
    await page.goto('about:blank');
    await page.goto(path);
    await expect(page.locator('.action button')).toBeVisible();
    await expect(page.locator('input[type=file]')).toBeHidden();
  }
});

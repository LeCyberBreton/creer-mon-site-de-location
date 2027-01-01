import { expect, type Page, test } from '@playwright/test';
import { addDone, longDate, reminder } from '../../src/last-time';

async function answer(page: Page, hash: string, value: string) {
  await page.goto(`/${hash}`);
  await page.getByRole('textbox').fill(value);
  await page.locator('.action button').click();
  await expect(page.getByRole('textbox')).not.toHaveValue(value);
}

test('someone who comes back is told what was done, when, and what follows', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-03-01T10:00:00') });
  await page.goto('/');
  await expect(page.getByText('vous avez fait')).toHaveCount(0);
  await answer(page, '#commune', 'Exempleville');
  await answer(page, '#nom', 'Le Gîte Martin');
  // Nothing to recall to someone who never left.
  await page.evaluate(() => (location.hash = ''));
  await expect(page.getByText('Commune : Exempleville')).toBeVisible();
  await expect(page.getByText('vous avez fait')).toHaveCount(0);

  await page.reload();
  await expect(page.getByText('Plus tôt aujourd’hui, vous avez fait : la commune et le nom.')).toBeVisible();

  await page.clock.setFixedTime(new Date('2027-03-04T10:00:00'));
  await page.reload();
  await expect(page.getByText('La dernière fois, le 1er mars 2027, vous avez fait : la commune et le nom.')).toBeVisible();
  await expect(page.getByText('touchez « Continuer le premier aperçu »')).toBeVisible();

  // Another day starts another list.
  await answer(page, '#nom', 'Le Gîte de Jean');
  await page.goto('/');
  await page.reload();
  await expect(page.getByText('Plus tôt aujourd’hui, vous avez fait : le nom.')).toBeVisible();
});

test('the reminder names each thing once, the latest at the end', () => {
  const at = (time: string) => new Date(`2027-03-21T${time}:00`);
  let last = addDone(undefined, 'photos', at('10:00'));
  last = addDone(last, 'message', at('10:30'));
  last = addDone(last, 'photos', at('10:45'));
  expect(last).toEqual({ at: at('10:45'), done: ['message', 'photos'] });
  expect(reminder(last, new Date('2027-04-02T09:00:00'))).toContain('le 21 mars 2027');
  expect(addDone(last, 'style', at('12:00')).done).toEqual(['style']);
  expect(longDate(new Date('2027-01-11T09:00:00'))).toBe('11 janvier 2027');
});

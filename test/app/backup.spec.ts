import { readFile } from 'node:fs/promises';
import { type Browser, expect, type Page, test } from '@playwright/test';
import { createKey, createBackup, openBackup, readKey, showKey } from '../../src/backup';
import { EMPTY } from '../../src/project';

const button = (page: Page, name: string) => page.getByRole('button', { name });
const project = { ...EMPTY, commune: 'Exempleville', name: 'Le Gîte Martin', guests: '4' };

async function answer(page: Page, commune: string) {
  await page.goto('/#commune');
  await page.getByRole('textbox').fill(commune);
  await button(page, 'Valider la commune').click();
  await page.goto('/');
  await expect(page.getByText(`Commune : ${commune}`)).toBeVisible();
}

async function backUp(page: Page) {
  await page.getByRole('link', { name: 'Sauvegarder votre projet' }).click();
  const key = await page.locator('.key').innerText();
  await button(page, 'J’ai noté ma clé').click();
  const downloading = page.waitForEvent('download');
  await button(page, 'Télécharger la sauvegarde').click();
  const download = await downloading;
  await expect(page.getByText('Le fichier est prêt')).toBeVisible();
  return { key, name: download.suggestedFilename(), content: await readFile(await download.path()) };
}

async function choose(page: Page, content: Buffer, name = 'copie.monsite') {
  await page.goto('/#restauration');
  const choosing = page.waitForEvent('filechooser');
  await button(page, 'Choisir le fichier').click();
  await (await choosing).setFiles({ name, mimeType: 'application/octet-stream', buffer: content });
}

async function otherDevice(browser: Browser, baseURL: string | undefined) {
  return (await browser.newContext({ baseURL: baseURL ?? '' })).newPage();
}

test('a backup is restored on another device, with its key', async ({ page, browser, baseURL }) => {
  await answer(page, 'Exempleville');
  const { key, name, content } = await backUp(page);
  expect(name).toMatch(/^sauvegarde-\d{4}-\d\d-\d\d\.monsite$/);
  expect(content.includes('Exempleville')).toBe(false);

  const other = await otherDevice(browser, baseURL);
  await choose(other, content);
  await other.getByRole('textbox').fill(key.toLowerCase());
  await button(other, 'Ouvrir la sauvegarde').click();
  await expect(other.getByRole('heading', { level: 1 })).toHaveText('Votre projet est restauré');
  await expect(other.getByRole('heading', { level: 1 })).toBeFocused();
  await button(other, 'Voir mon projet').click();
  await other.reload();
  await expect(other.getByText('Commune : Exempleville')).toBeVisible();
  // The paper stays the right one for the next backups.
  await other.getByRole('link', { name: 'Sauvegarder votre projet' }).click();
  await button(other, 'Revoir ma clé').click();
  await expect(other.locator('.key')).toHaveText(key);
  await other.context().close();
});

test('replacing a project is asked first, and can be undone', async ({ page }) => {
  await answer(page, 'Exempleville');
  const { key, content } = await backUp(page);
  await answer(page, 'Autreville');
  await expect(page.getByText('Votre projet a changé depuis')).toBeVisible();

  await choose(page, content);
  await page.getByRole('textbox').fill(key);
  await button(page, 'Ouvrir la sauvegarde').click();
  await expect(page.getByText('Votre projet actuel : Autreville.')).toBeVisible();
  await button(page, 'Remplacer mon projet').click();
  await button(page, 'Annuler et reprendre').click();
  await expect(page.getByText('Commune : Autreville')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Commune : Autreville')).toBeVisible();
});

test('a refused backup leaves the project as it was', async ({ page }) => {
  await answer(page, 'Autreville');
  const key = createKey();
  const good = Buffer.from(await createBackup({ project, photos: {}, voice: undefined }, key, new Date()));
  const altered = Buffer.from(good);
  altered[altered.length - 1]! ^= 1;

  await choose(page, Buffer.from('a holiday photo'), 'photo.jpg');
  await expect(page.getByRole('alert')).toContainText('n’est pas une sauvegarde de votre projet');
  const newer = Buffer.from(good);
  newer[7] = 99;
  await choose(page, newer);
  await expect(page.getByRole('alert')).toContainText('version plus récente');
  for (const [content, typed, message] of [
    [good, key.slice(0, -1), 'une erreur dans la clé'],
    [good, createKey(), 'n’ouvre pas ce fichier'],
    [altered, key, 'n’ouvre pas ce fichier'],
  ] as const) {
    await page.goto('/');
    await choose(page, content);
    await page.getByRole('textbox').fill(typed);
    await button(page, 'Ouvrir la sauvegarde').click();
    await expect(page.getByRole('alert')).toContainText(message);
  }
  await page.goto('/');
  await page.reload();
  await expect(page.getByText('Commune : Autreville')).toBeVisible();
});

test('the key shown stays the same when the page closes before it is confirmed', async ({ page }) => {
  await answer(page, 'Exempleville');
  await page.goto('/#sauvegarde');
  const key = await page.locator('.key').innerText();
  await page.reload();
  await expect(page.locator('.key')).toHaveText(key);
});

test('without a project there is nothing to back up, only to restore', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Vous n’avez pas encore de sauvegarde')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Restaurer une sauvegarde' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sauvegarder votre projet' })).toHaveCount(0);
});

test('a key read from paper forgives its look, not its mistakes', () => {
  const key = createKey();
  expect(readKey(showKey(key).toLowerCase())).toBe(key);
  expect(readKey(key.replaceAll('0', 'O').replaceAll('1', 'l'))).toBe(key);
  for (let i = 0; i < key.length; i++) {
    const wrong = key.slice(0, i) + (key[i] === '7' ? '8' : '7') + key.slice(i + 1);
    expect(() => readKey(wrong)).toThrow('mistyped-key');
  }
});

test('every part of the file is protected, and its content is checked', async () => {
  const key = createKey();
  const file = await createBackup({ project, photos: {}, voice: undefined }, key, new Date());
  expect((await openBackup(file, key)).content.project).toEqual(project);
  for (let i = 0; i < file.length; i++) {
    const altered = file.slice();
    altered[i]! ^= 1;
    await expect(openBackup(altered, key)).rejects.toThrow();
  }
  // An unknown setting is ignored; a wrong one refuses the whole file.
  const extra = await createBackup({ project: { ...project, unknown: 1 } as typeof project, photos: {}, voice: undefined }, key, new Date());
  expect((await openBackup(extra, key)).content.project).toEqual(project);
  for (const commune of [1, null, 'a'.repeat(101)]) {
    const wrong = await createBackup({ project: { ...project, commune } as typeof project, photos: {}, voice: undefined }, key, new Date());
    await expect(openBackup(wrong, key)).rejects.toThrow('invalid');
  }
});

test('backups made by the earlier versions still open', async () => {
  const first = 'U0lUT0xPQwHtlCnC4je2ZmLcLvqpyO324CxuQAjH7+UsXrQc+R8gt9KynZMFRKL6cv7Iz0wMLUZTA+5Q6xnJMiTiJQGFU0MN2fuY8noQzsID91yV8okqYhyz2YKJlgg/P/G4DpbuLf6zwFGKnR0ZujCN6SME44QPnFY3SJGiYA==';
  const second = 'U0lUT0xPQwK+4DMkwTa4bR4i2KoUSkA0B0JRYiksytToqtb6LUF4Cqcjbqht1AQoGub5sDEw9W7xUZNuYMDMmF7RCV3/mCXV6L8cqUIC6rOkNXEczTzc1xx3SFNRXSJrRlKsAFsaMOIltbj9uYNwoH/ytMZ+WlhDIr9IaHbyAUgZx2pV0Cri41LY4PrxzyM8hQbxL5lJpjotMhRgHTzGwnfNjMfq';
  for (const [content, key, expected] of [
    [first, 'W9A1 001E YTJ4 JHE9 N2X1 C1RD', { ...EMPTY, commune: 'Exempleville' }],
    [second, 'AZTAZ1DRYF4BXQ7F2YRF3NP9', project],
  ] as const) {
    const opened = await openBackup(new Uint8Array(Buffer.from(content, 'base64')), key);
    expect(opened.content.project).toEqual(expected);
    expect(opened.content.photos).toEqual({});
  }

  const third = 'U0lUT0xPQwNOGfZJMx1kOw+KPxXn4it2fXRb/JZoDqoxb2jsOXVFwT5GwV9mHCRzc2bn4U4zyY1+3b+0iEDrI+qMieHwFwwwphP+1anqgQJZEuZjrUJot4qBHbLhuji/TXCdb4vNzPsV1ZaoDZzzpmzYgLWV40pU1GRi091qRVDpFZdM9f5IGS/W5iZszbcAEk9K2uPeZ88438U1fBGvdslwYS28wAXI/qknTmrETJMRKk/MCwvSL6pGkNlIaV4mpyTToXCYMdYHmw451oIRv234QtM7/BjSI5MWCWvwqdhnmRDWm/qKfG4XcLUbtz0eaRyjXyM=';
  const opened = await openBackup(new Uint8Array(Buffer.from(third, 'base64')), 'ANMSFVR58D5AFCN4P2B3Y6WS');
  expect(opened.content.project).toEqual(project);
  expect(opened.content.photos.kitchen).toMatchObject({ id: 'one', width: 3, height: 2 });
  expect(opened.content.voice).toBeUndefined();

  const fourth = 'U0lUT0xPQwTGvLxKhD41jldlH2A6LwAOOOttmqpgkhW+cB/16HS/X9sbGP/qajGP61lWdxXjQ4nzIyFjdIQo4+ZqdVkNLCBWcr6KRz9zaavH6+1mycw9Gehtlf/1ykFFCTui4k2+TMSN0bKteLpxsg7cCNd9d6F8gZdKLGv2vJip4B3zPc0HjDWFR36vmPWTlJEouvci1EtjxtuNRQ6ZcxlBQrBvRt14KF+LLmjb1BXZANKYHGICjVpzIuOuh0ONwhf1tGPmbA8lrMxNMwTxo6eztTirqh8Q2st1n20RBcYfE2e73a9c7BP4tCLbrVu3oDxM78aAvOKB0lDi9kdJHUAY1dzcyqO0K+A8NGKxSg==';
  const { content, ignored } = await openBackup(new Uint8Array(Buffer.from(fourth, 'base64')), 'BTWBY31WKHE02F04QXYJTKBD');
  expect(content.project).toEqual({ ...project, welcome: 'Bienvenue.' });
  expect(content.voice).toMatchObject({ id: 'two', seconds: 2 });
  expect(ignored).toBe(false);

  const fifth = 'U0lUT0xPQwWhQQj2jwuss6RSEcOGNJwkA0TQR4qiQM6tDATBcWNelB1BJokchIuMn/Iqo7qkPm1kzOF3lyOoTkGVOnoTamCxEL1lCJcEVH+wnGc9+ggBHzcHPfUK2jMvInSFMPJtWvQnFfMr4IfZQCtCkrH+yU8UpwFJieCjlwbE/UKZQefoLkA2SfEQbSzGp95hIpZFN2rgo0oNzsFRjBr8l69czq3MShQWl4Ru5PJZchsMCHRmP8aE4c0IjLLreWX3PS1KDr56yrIRgCW7jRxclu9iklTTfrMheuqsfzPjfqVW+96matmboaaQnDa65zwOplhropYdNt7TiUTY1IK0BbTxQfz+kBdQ7Ay0oCyaixMZusqwwc4x0NU=';
  const styled = await openBackup(new Uint8Array(Buffer.from(fifth, 'base64')), 'B34E642A41560DXK7J18VVB0');
  expect(styled.content.project).toEqual({
    ...project,
    welcome: 'Bienvenue.',
    place: 'sea',
    character: 'warm',
    stays: 'family,rest',
    design: 'sea-dark-warm',
  });
  expect(styled.ignored).toBe(false);

  const sixth = 'U0lUT0xPQwbcz0m7HnNXhUzGZoohpmm1yzQskHO6iOk+nhnWDdLcaHMkeZaDvFFfWqYqhWvFSol2gCPjYFjTO3eiA5nSPd5bG9KR43xBKMrTrx95a3M7iGrGtQ0fMlUNtU0HB7NdS63tQM+Gu2JJMX5TSEf8IESU3+BIKJUuGQogZx8sY6lF3zKzL1xNXXbsCF4+GpFPFw3IMJbwig5KvZinT291z4B+VvYgVZ20J3X5ycDpS+NbRZEfzwV0HrLOVdd/kONoTG+qs+Q/u0nCfHyDlUGvBPfcgG1oxRQ8kZdM3NMGIKsGwnm89Nx/BkZ+G2Nqei/sodhtY/4a7My2KL741B30pz7qGK21sSuFQIgCDxjNSM+4fgHOYpCe+1ihQz5DzX8bbRcvQlac00R3lJhFEXgF47vLa0BmzLs8mX8cvdS7ldq8';
  const adjusted = await openBackup(new Uint8Array(Buffer.from(sixth, 'base64')), 'F3GK3KP2NK4JMADQN7XV5VNR');
  expect(adjusted.content.project).toEqual({ ...styled.content.project, cover: 'kitchen', settings: 'photos,text' });
  expect(adjusted.ignored).toBe(false);

  const seventh = 'U0lUT0xPQwc3iv47Q/T0QbKaOlj8ZGCDeIMFgWNUgluWakEIGMSn697Tg+m8lBEHKoXlY3rlNOrjQLL/k6DOS8BeM42spIE8C5U3PKlE0TT9/HnN8aEIBWSgLJGH4rPaKbrsb3yLa06TGL98Tbep6UmBh2WNq5zClopEm0dEFMRDkir1Vhkb1Vuwi9UexkbzpybCDwroVMlBtJZldxwgeEyu3BiAO0p+7iDWm9dhLq5XZg+2P/sUPxRgI5PZdo1srZ956xinecy8p8p9f5YXhEpmgzOQbugHBu7cTKe0154VYQUQWAXZBX2J0/38eDzxu2+8I20QXNi4KScRR5Z983b208oymzRyY+tKwXWzPYOSZvlxn5Fibd5KUbegP1vVS76Rirg6Oqk35JGml69HtYw9Un/uQl1BpA1wCmRY2fKQcoQlwcUZZXgD+OsJ9ahc3rVq';
  const animated = await openBackup(new Uint8Array(Buffer.from(seventh, 'base64')), 'E5PBG9WVYNSNGCX1BP3V776R');
  expect(animated.content.project).toEqual({ ...styled.content.project, arrival: 'sea', mood: 'soft' });
  expect(animated.ignored).toBe(false);
});

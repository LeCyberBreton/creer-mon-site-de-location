import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { createBackup, createKey, openBackup } from '../../src/backup';
import { EMPTY } from '../../src/project';

const button = (page: Page, name: string) => page.getByRole('button', { name });
const title = (page: Page) => page.getByRole('heading', { level: 1 });
const TEXT = 'Bienvenue, ici vous êtes au calme.';

// A pretend microphone and recorder: simulated phones have none. "stopped"
// counts how many times the microphone was given back.
async function pretend(page: Page) {
  await page.addInitScript(() => {
    const track = { stop: () => (document.documentElement.dataset.stopped = 'yes') };
    const media = { getUserMedia: async () => ({ getTracks: () => [track] }) };
    Object.defineProperty(navigator, 'mediaDevices', { value: media, configurable: true });
    class Recorder {
      static isTypeSupported = (type: string) => type === 'audio/webm';
      state = 'inactive';
      mimeType = 'audio/webm';
      ondataavailable?: (event: { data: Blob }) => void;
      onstop?: () => void;
      start() {
        this.state = 'recording';
      }
      stop() {
        this.state = 'inactive';
        this.ondataavailable?.({ data: new Blob([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1, 2])]) });
        this.onstop?.();
      }
    }
    Object.assign(window, { MediaRecorder: Recorder });
  });
}

async function speak(page: Page) {
  await button(page, 'Enregistrer').click();
  await expect(title(page)).toHaveText('Parlez maintenant');
  await button(page, 'Arrêter').click();
  await expect(title(page)).toHaveText('Réécoutez votre message');
}

test('a voice is kept with its text, then goes with the backup', async ({ page }) => {
  await pretend(page);
  await page.goto('/#message');
  await expect(page.locator('html')).not.toHaveAttribute('data-stopped');
  await speak(page);
  await expect(title(page)).toBeFocused();
  await expect(page.locator('html')).toHaveAttribute('data-stopped');
  await button(page, 'Non, garder ce message').click();

  await expect(title(page)).toHaveText('Que dites-vous dans ce message ?');
  await button(page, 'Valider le texte').click();
  await expect(page.getByRole('alert')).toContainText('écrivez en quelques mots');
  await page.getByRole('textbox').fill(TEXT);
  await button(page, 'Valider le texte').click();
  await expect(title(page)).toHaveText('Créer mon site de location');
  await page.goto('/#message');
  await page.reload();
  await expect(button(page, 'Écouter (1 seconde)')).toBeVisible();

  await page.goto('/#sauvegarde');
  const key = await page.locator('.key').innerText();
  await button(page, 'J’ai noté ma clé').click();
  const downloading = page.waitForEvent('download');
  await button(page, 'Télécharger la sauvegarde').click();
  const file = await readFile(await (await downloading).path());
  const { voice, project } = (await openBackup(new Uint8Array(file), key)).content;
  expect(project.welcome).toBe(TEXT);
  expect(voice).toMatchObject({ type: 'audio/webm', seconds: 1 });
  expect([...new Uint8Array(voice!.bytes)]).toEqual([0x1a, 0x45, 0xdf, 0xa3, 1, 2]);
});

test('a voice can be refused, removed and taken back', async ({ page }) => {
  await pretend(page);
  await page.goto('/#message');
  await speak(page);
  await button(page, 'Oui, ou je veux recommencer').click();
  await expect(button(page, 'Écouter')).toHaveCount(0);
  await speak(page);
  await button(page, 'Non, garder ce message').click();
  await page.getByRole('link', { name: 'Retour' }).click();
  await button(page, 'Supprimer ce message').click();
  await expect(button(page, 'Écouter')).toHaveCount(0);
  await button(page, 'Reprendre le message précédent').click();
  await page.reload();
  await expect(button(page, 'Écouter')).toBeVisible();
});

test('leaving the screen gives the microphone back', async ({ page }) => {
  await pretend(page);
  await page.goto('/#message');
  await button(page, 'Enregistrer').click();
  await expect(title(page)).toHaveText('Parlez maintenant');
  await page.getByRole('link', { name: 'Retour' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-stopped');
});

test('the recording stops by itself after a minute', async ({ page }) => {
  await pretend(page);
  await page.clock.install();
  await page.goto('/#message');
  await button(page, 'Enregistrer').click();
  await expect(title(page)).toHaveText('Parlez maintenant');
  await page.clock.runFor(61_000);
  await expect(title(page)).toHaveText('Réécoutez votre message');
  await expect(page.getByText('Votre message dure une minute.')).toBeVisible();
});

test('a refused microphone does not block: the message can be written', async ({ page }) => {
  await pretend(page);
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
  });
  await page.goto('/#message');
  await button(page, 'Enregistrer').click();
  await expect(page.getByRole('alert')).toContainText('Le micro n’est pas autorisé.');
  await page.getByRole('link', { name: 'Écrire un texte, sans la voix' }).click();
  await page.getByRole('textbox').fill(TEXT);
  await button(page, 'Valider le texte').click();
  await page.reload();
  await page.goto('/#message-texte');
  await expect(page.getByRole('textbox')).toHaveValue(TEXT);
});

test('without a recorder, only the text is offered', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'MediaRecorder');
  });
  await page.goto('/#message');
  await button(page, 'Écrire mon message').click();
  await expect(title(page)).toHaveText('Écrivez votre message d’accueil');
  await button(page, 'Valider le texte').click();
  await expect(title(page)).toHaveText('Créer mon site de location');
});

test('a real recording is made and played', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only the simulated Android has a recorder that works without a microphone');
  // A real sound in place of the microphone, recorded and played by the browser.
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      const sound = context.createOscillator();
      const output = context.createMediaStreamDestination();
      sound.connect(output);
      sound.start();
      return output.stream;
    };
  });
  await page.goto('/#message');
  await button(page, 'Enregistrer').click();
  await expect(page.getByText('1 seconde')).toBeVisible();
  await button(page, 'Arrêter').click();
  await button(page, 'Écouter').click();
  await expect(button(page, 'Mettre en pause')).toBeVisible();
  await expect(button(page, 'Écouter')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('something else than a sound is refused in a backup', async () => {
  const key = createKey();
  const project = { ...EMPTY, commune: 'Exempleville' };
  const voice = { id: 'one', type: 'audio/webm', seconds: 1, bytes: new TextEncoder().encode('<script>').buffer };
  const file = await createBackup({ project, photos: {}, voice }, key, new Date());
  await expect(openBackup(file, key)).rejects.toThrow('invalid');
});

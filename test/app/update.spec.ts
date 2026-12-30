import { createHash } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { publishedFiles } from '../../tools/offline.ts';

test.use({ serviceWorkers: 'allow' });

const TYPES: Record<string, string> = {
  '': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
};
const NEW_VERSION = 'meta[name="test-version"]';

let server: Server;
let address: string;
let files: Map<string, Buffer>;

// Publishes a new version: another page, and the service worker that lists it.
function publish(): void {
  const hash = (data: Buffer) => createHash('sha256').update(data).digest('base64');
  const before = files.get('/')!;
  const after = Buffer.from(before.toString().replace('<head>', '<head><meta name="test-version" content="2">'));
  const worker = files.get('/sw.js')!.toString();
  files.set('/', after);
  files.set(
    '/sw.js',
    Buffer.from(worker.replaceAll(hash(before), hash(after)).replace(/(["'`])[0-9a-f]{12}\1/, '"new-version"')),
  );
}

test.beforeEach(async () => {
  files = publishedFiles(fileURLToPath(new URL('../../dist', import.meta.url)));
  server = createServer((request, response) => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname;
    const file = files.get(path);
    response.writeHead(file ? 200 : 404, { 'content-type': TYPES[extname(path)] ?? 'text/plain' });
    response.end(file);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  address = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
});

test.afterEach(() => {
  server.closeAllConnections();
  server.close();
});

test('a new version appears by itself, even with another tab open', async ({ context, page }) => {
  await page.goto(address);
  await expect(page.getByText('sans connexion')).toBeVisible();
  const other = await context.newPage();
  await other.goto(`${address}essai-stockage`);

  publish();
  await page.goto(address);
  await expect(page.locator(NEW_VERSION)).toBeAttached({ timeout: 15_000 });
});

test('a new version does not interrupt someone who is answering', async ({ page }) => {
  await page.goto(address);
  await expect(page.getByText('sans connexion')).toBeVisible();
  await page.goto(`${address}#commune`);
  await page.reload();
  const answer = page.getByLabel('Dans quelle commune est votre location ?');
  await answer.fill('Exempleville');

  publish();
  await page.evaluate(async () => {
    const changed = new Promise((resolve) => {
      navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true });
    });
    await (await navigator.serviceWorker.ready).update();
    await changed;
  });
  await expect(answer).toHaveValue('Exempleville');
  await expect(page.locator(NEW_VERSION)).not.toBeAttached();

  // The next question follows: still no interruption.
  await page.getByRole('button', { name: 'Valider la commune' }).click();
  await expect(page.getByLabel('Quel est le nom de votre location ?')).toBeVisible();
  await expect(page.locator(NEW_VERSION)).not.toBeAttached();

  // It appears back on the home page, and the answer is still there.
  await page.goto(`${address}#`);
  await expect(page.locator(NEW_VERSION)).toBeAttached();
  await expect(page.getByText('Commune : Exempleville')).toBeVisible();
});

// Checks the published application: same files as the ones just built, over HTTPS,
// with their security headers. Run by CI after each deployment.
import { fileURLToPath } from 'node:url';
import { publishedFiles } from '../../tools/offline.ts';
import { headerProblems } from './headers.ts';

const LIVE_URL = 'https://creer-mon-site-de-location.lecyberbreton.workers.dev';
const ATTEMPTS = 12;
const WAIT_MS = 5000;

const files = publishedFiles(fileURLToPath(new URL('../../dist', import.meta.url)));

async function fileProblems(path: string, built: Buffer): Promise<string[]> {
  const response = await fetch(LIVE_URL + path, { cache: 'no-store', redirect: 'error' });
  if (response.status !== 200) return [`${path} status: expected 200, got ${response.status}`];
  const headers = Object.fromEntries(response.headers);
  if (path === '/') {
    console.log(`Headers received: ${Object.keys(headers).sort().join(', ')}`);
    // Cloudflare adds its own network error reports (CFW-026).
    for (const name of ['nel', 'report-to']) console.log(`${name}: ${headers[name] ?? 'absent'}`);
  }
  const found = headerProblems(headers).map((problem) => `${path} ${problem}`);
  // One different byte would also stop the copy kept for use without a connection.
  if (!built.equals(Buffer.from(await response.arrayBuffer()))) found.push(`${path} content: not the file just built`);
  return found;
}

async function problems(): Promise<string[]> {
  const all = await Promise.all([...files].map(([path, built]) => fileProblems(path, built)));
  return all.flat();
}

// A new version can take a moment to reach every Cloudflare server.
for (let attempt = 1; ; attempt += 1) {
  const found = await problems().catch((e: unknown) => [`request failed: ${String(e)}`]);
  if (found.length === 0) break;
  if (attempt === ATTEMPTS) throw new Error(`${LIVE_URL} is not as expected:\n${found.join('\n')}`);
  await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
}
console.log(`${LIVE_URL}: the ${files.size} files are the ones just built, with their security headers.`);

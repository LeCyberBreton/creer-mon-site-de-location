// Checks the published application: same page as the one just built, over HTTPS,
// with its security headers. Run by CI after each deployment.
import { readFile } from 'node:fs/promises';
import { headerProblems } from './headers.ts';

const LIVE_URL = 'https://sitoloc.lecyberbreton.workers.dev/';
const ATTEMPTS = 12;
const WAIT_MS = 5000;

const built = await readFile(new URL('../../dist/index.html', import.meta.url), 'utf8');

async function problems(): Promise<string[]> {
  const response = await fetch(LIVE_URL, { cache: 'no-store', redirect: 'error' });
  if (response.status !== 200) return [`status: expected 200, got ${response.status}`];
  const headers = Object.fromEntries(response.headers);
  console.log(`Headers received: ${Object.keys(headers).sort().join(', ')}`);
  // Cloudflare can add its own network error reports (CFW-026).
  for (const name of ['nel', 'report-to']) console.log(`${name}: ${headers[name] ?? 'absent'}`);
  const found = headerProblems(headers);
  if ((await response.text()) !== built) found.push('page: not the version just built');
  return found;
}

// A new version can take a moment to reach every Cloudflare server.
for (let attempt = 1; ; attempt += 1) {
  const found = await problems().catch((e: unknown) => [`request failed: ${String(e)}`]);
  if (found.length === 0) break;
  if (attempt === ATTEMPTS) throw new Error(`${LIVE_URL} is not as expected:\n${found.join('\n')}`);
  await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
}
console.log(`${LIVE_URL} is the version just built, with its security headers.`);

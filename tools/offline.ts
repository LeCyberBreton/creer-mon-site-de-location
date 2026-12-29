// Lists the built files, and gives this list to the service worker.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

export const WORKER_FILE = 'sw.js';
// Read by Cloudflare, not published.
const NOT_PUBLISHED = ['_headers'];
// Temporary page, notices and the worker itself: not needed without a connection.
// The films neither: they are heavy, and the site opens without them.
const ONLINE_ONLY = /^\/(essai-stockage|assets\/(trial-.*|.*\.mp4)|licenses\.md|fonts-license\.txt|sw\.js)$/;

// Published address of each file: Cloudflare serves "page.html" as "/page".
export function publishedFiles(directory: string): Map<string, Buffer> {
  return new Map(
    readdirSync(directory, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && !NOT_PUBLISHED.includes(entry.name))
      .map((entry) => join(entry.parentPath, entry.name))
      .sort()
      .map((file) => {
        const path = file.slice(directory.length).replaceAll('\\', '/');
        return [path.replace(/(index)?\.html$/, ''), readFileSync(file)];
      }),
  );
}

export function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    writeBundle({ dir }) {
      if (!dir) throw new Error('missing output directory');
      const sha = (data: string | Buffer) => createHash('sha256').update(data);
      const files = Object.fromEntries(
        [...publishedFiles(dir)]
          .filter(([path]) => !ONLINE_ONLY.test(path))
          .map(([path, content]) => [path, `sha256-${sha(content).digest('base64')}`]),
      );
      const list = JSON.stringify(files);
      const worker = join(dir, WORKER_FILE);
      const code = readFileSync(worker, 'utf8');
      if (!code.includes('__FILES__') || !code.includes('__VERSION__')) throw new Error('nothing to fill in');
      writeFileSync(
        worker,
        code
          .replaceAll('__FILES__', () => list)
          .replaceAll('__VERSION__', JSON.stringify(sha(list).digest('hex').slice(0, 12))),
      );
    },
  };
}

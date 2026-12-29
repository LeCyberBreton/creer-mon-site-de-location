import { defineConfig } from 'vite';
import { offline, WORKER_FILE } from './tools/offline.ts';

export default defineConfig({
  plugins: [offline()],
  build: {
    // The storage trial is a temporary page, removed once phones have been tested.
    rolldownOptions: {
      input: { index: 'index.html', trial: 'essai-stockage.html', worker: 'src/service-worker/worker.ts' },
      output: {
        // The worker keeps the same address from one version to the next.
        entryFileNames: ({ name }) => (name === 'worker' ? WORKER_FILE : 'assets/[name]-[hash].js'),
      },
    },
    // Source maps would expose local paths (CONF-024).
    sourcemap: false,
    // Publish the license notices of the bundled libraries, as they require.
    license: { fileName: 'licenses.md' },
  },
});

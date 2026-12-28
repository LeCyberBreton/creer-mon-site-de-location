import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // The storage trial is a temporary page, removed once phones have been tested.
    rolldownOptions: { input: ['index.html', 'essai-stockage.html'] },
    // Source maps would expose local paths (CONF-024).
    sourcemap: false,
    // Publish the license notices of the bundled libraries, as they require.
    license: { fileName: 'licenses.md' },
  },
});

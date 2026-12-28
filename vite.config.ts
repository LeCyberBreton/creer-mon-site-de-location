import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // Source maps would expose local paths (CONF-024).
    sourcemap: false,
    // Publish the license notices of the bundled libraries, as they require.
    license: { fileName: 'licenses.md' },
  },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createStorageMiddleware, ensureStorageDirs } from './server/storageMiddleware.js';

function salonStoragePlugin() {
  return {
    name: 'salon-persistent-storage',
    configureServer(server) {
      const { imagesDir, dbPath } = ensureStorageDirs(process.cwd());
      server.middlewares.use(createStorageMiddleware(process.cwd()));
      server.config.logger.info(`  Persistent images folder: ${imagesDir}`);
      server.config.logger.info(`  SQLite database file:     ${dbPath}`);
    },
    configurePreviewServer(server) {
      ensureStorageDirs(process.cwd());
      server.middlewares.use(createStorageMiddleware(process.cwd()));
    },
  };
}

export default defineConfig({
  plugins: [react(), salonStoragePlugin()],
  server: {
    watch: {
      ignored: ['**/storage/**'],
    },
  },
});

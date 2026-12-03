import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const buildId = Date.now().toString(36);

/** Writes precache.json: every built file, so the service worker can make the app work offline from the first visit. */
function precacheList(): Plugin {
  return {
    name: 'precache-list',
    apply: 'build',
    writeBundle(options, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map'));
      writeFileSync(join(options.dir ?? 'dist', 'precache.json'), JSON.stringify(files));
    },
  };
}

export default defineConfig({
  base: './',
  define: { __BUILD_ID__: JSON.stringify(buildId) },
  plugins: [precacheList()],
  server: { host: true },
  preview: { host: true },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

function collectFiles(dir, baseDir = dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(fullPath, baseDir));
    } else if (entry.name !== 'sw.js') {
      const rel = `/${fullPath.slice(baseDir.length + 1).replaceAll('\\', '/')}`;
      files.push({ rel, fullPath });
    }
  }
  return files;
}

/**
 * Generates dist/sw.js with all built assets precached and Network-First navigation
 * so Vercel deployments update immediately when online while still working offline.
 */
function pwaServiceWorkerPlugin() {
  let outDir = 'dist';
  return {
    name: 'pwa-service-worker',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const files = collectFiles(outDir).sort((a, b) => a.rel.localeCompare(b.rel));
      const hash = createHash('sha256');
      for (const file of files) {
        hash.update(file.rel);
        hash.update(readFileSync(file.fullPath));
      }
      const cacheName = `reading-math-${hash.digest('hex').slice(0, 10)}`;
      const precacheUrls = Array.from(new Set(['/', ...files.map((f) => f.rel)]));

      const swSource = `const CACHE_NAME = ${JSON.stringify(cacheName)};
const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Always check network first for page navigations so Vercel updates load immediately when online
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
          return response;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Immutable hashed Vite assets and bundled word audio clips can be served cache-first
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/audio/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
    return;
  }

  // Other static files (manifest, icons): network-first with cache fallback
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
`;
      writeFileSync(join(outDir, 'sw.js'), swSource, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), pwaServiceWorkerPlugin()],
});

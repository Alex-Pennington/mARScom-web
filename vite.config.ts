/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// React's production build names its error decoder by an outside URL. Nothing fetches
// it, but dist/ must hold no outside URL at all (spec section 0), so the URL is replaced
// with a plain word at build time. The offline check (scripts/check-offline.mjs) then
// proves dist/ is clean.
function noOutsideUrls(): Plugin {
  return {
    name: 'gale-no-outside-urls',
    apply: 'build',
    renderChunk(code) {
      const out = code.replace(/https:\/\/(?:reactjs\.org|react\.dev)\/[A-Za-z0-9_./?=#-]*/g, 'react-error:');
      return out === code ? null : { code: out, map: null };
    },
  };
}

// The Content Security Policy for the built app (index.html meta). Allow the core's WebSocket
// and same-origin requests for UPS status. Scripts, styles, fonts and images stay local. Built-in
// only: the dev server injects inline scripts and styles that this policy refuses.
export const CSP = [
  "default-src 'self'",
  "connect-src ws://127.0.0.1:4101 'self'",
  "font-src 'self'",
  "img-src 'self' data:",
  "style-src 'self'",
  "script-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

function kioskBuild(): Plugin {
  return {
    name: 'gale-kiosk-build',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
    },
    // The font's licence travels with the font (OFL-1.1, section 2).
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'OFL.txt', source: readFileSync(new URL('./src/assets/fonts/OFL.txt', import.meta.url)) });
    },
  };
}

// The reference PDFs, served by the dev server as the kiosk's station maps serve them.
function devReferences(): Plugin {
  return {
    name: 'gale-dev-references',
    apply: 'serve',
    configureServer(server) {
      // In the kiosk the station maps install these under the core's web root.
      for (const file of ['NIFOG-2.02-2025-01.pdf', 'AUXFOG-1.1.pdf']) {
        server.middlewares.use('/references/' + file, (_req, res) => {
          res.setHeader('Content-Type', 'application/pdf');
          res.end(readFileSync(new URL('./docs/references/cisa/' + file, import.meta.url)));
        });
      }
    },
  };
}

// Hash the original bytes for the synchronous dev build, including on insecure HTTP origins.
function guideHashes(): Plugin {
  return {
    name: 'gale-guide-hashes',
    enforce: 'pre',
    load(id) {
      const [file, query] = id.split('?');
      if (!file.endsWith('.page') || !new URLSearchParams(query).has('guideHash')) return;
      const digest = createHash('sha256').update(readFileSync(file)).digest('hex');
      return `export default "${digest}"`;
    },
  };
}

export default defineConfig({
  plugins: [guideHashes(), react(), noOutsideUrls(), kioskBuild(), devReferences()],
  base: './',
  build: { outDir: 'dist', sourcemap: false, assetsInlineLimit: 0 },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  test: {
    // T0 runs other checks alongside these jsdom workers.
    maxWorkers: 4,
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs'],
    setupFiles: ['src/test-setup.ts'],
  },
});

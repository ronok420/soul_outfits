import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv, type Plugin, type ProxyOptions } from 'vite';
import path from 'node:path';

/** Preload the two above-the-fold fonts (latin subset) so text never waits on a late font discovery. */
function preloadFonts(): Plugin {
  return {
    name: 'preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const names = Object.keys(ctx.bundle ?? {}).filter((f) => /(fraunces-latin-opsz-normal|manrope-latin-wght-normal)-.*\.woff2$/.test(f));
        return names.map((n) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: '/' + n, crossorigin: '' }, injectTo: 'head' as const }));
      },
    },
  };
}

/**
 * Dev proxy: the browser talks to http://localhost:5173/api (same origin) and Vite forwards to the real backend.
 * Cookies then belong to localhost, so admin login works against the live API with NO CORS / SameSite settings on the server.
 * Target: DEV_API_TARGET in client/.env (default: the live Render API). For a local backend use http://localhost:4000.
 */
function backendProxy(target: string): Record<string, ProxyOptions> {
  const opts: ProxyOptions = {
    target, changeOrigin: true, secure: true,
    configure: (proxy) => {
      proxy.on('proxyReq', (req) => req.removeHeader('origin')); // server sees a plain same-site request
      proxy.on('proxyRes', (res) => {
        const c = res.headers['set-cookie'];
        // the browser is on plain http://localhost: drop Secure and downgrade SameSite=None so the cookie is accepted everywhere
        if (c) res.headers['set-cookie'] = c.map((v) => v.replace(/;\s*Secure/i, '').replace(/SameSite=None/i, 'SameSite=Lax'));
      });
    },
  };
  return { '/api': opts, '/uploads': opts, '/sitemap.xml': opts };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.DEV_API_TARGET || 'https://soul-outfits.onrender.com';
  return {
    plugins: [react(), tailwindcss(), preloadFonts()],
    resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
    server: { port: 5173, proxy: backendProxy(target) },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return;
            if (/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom)\//.test(id)) return 'react';
            if (/node_modules\/(motion|framer-motion|motion-dom|motion-utils)\//.test(id)) return 'motion';
            if (/node_modules\/(@tanstack|zustand)\//.test(id)) return 'data';
          },
        },
      },
    },
  };
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { pages, layout } from './scripts/pages.mjs';

export default defineConfig({
  // The public feed accepts browser requests from the production domain only.
  server: { proxy: {
    '^/api/activity$': { target: 'https://erynlasgalen.com', changeOrigin: true },
    '^/referee/v1/check$': {
      target: 'https://erynlasgalen.com', changeOrigin: true,
      configure: proxy => proxy.on('proxyReq', request => request.removeHeader('origin'))
    }
  } },
  plugins: [react(), {
    name: 'personal-site',
    transformIndexHtml: { order:'pre', handler: html => layout(html) },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        req.url = req.url?.replace(/^\/(check|work|referee)(?=\?|$)/, '/$1/index.html');
        next();
      });
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = new URL(req.url || '/', 'http://localhost').pathname;
        const body = pages.get(path.replace(/^\//, '').replace(/\/$/, '/index.html')) ??
          pages.get(path.slice(1) + '/index.html');
        if (!body) {
          req.url = req.url?.replace(/^\/check(?=\?|$)/, '/check/index.html');
          return next();
        }
        res.setHeader('Content-Type','text/html; charset=utf-8');
        res.end(body);
      });
    },
    generateBundle() {
      for (const [fileName, source] of pages) this.emitFile({type:'asset', fileName, source});
    }
  }],
  build: { rolldownOptions: {input: ['index.html','check/index.html']} }
});

import { defineConfig, type Connect } from 'vite';
import { redirects } from './vercel.json';
import react from '@vitejs/plugin-react';
import { pages, layout } from './scripts/pages.mjs';

// Mirror the former dashboard's exact Vercel routes during development and preview.
const redirectWork: Connect.NextHandleFunction = (req, res, next) => {
  const { pathname, search } = new URL(req.url || '/', 'http://localhost');
  const rule = redirects.find(({ source }) => source.startsWith('/work') && source === pathname);
  if (!rule) return next();
  res.writeHead(rule.permanent ? 308 : 307, { Location: rule.destination + search });
  res.end();
};

export default defineConfig({
  // The public feed accepts browser requests from the production domain only.
  server: { proxy: { '^/api/activity$': { target: 'https://erynlasgalen.com', changeOrigin: true } } },
  plugins: [react(), {
    name: 'personal-site',
    transformIndexHtml: { order:'pre', handler: html => layout(html) },
    configurePreviewServer(server) {
      server.middlewares.use(redirectWork);
      server.middlewares.use((req, _res, next) => {
        req.url = req.url?.replace(/^\/check(?=\?|$)/, '/check/index.html');
        next();
      });
    },
    configureServer(server) {
      server.middlewares.use(redirectWork);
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

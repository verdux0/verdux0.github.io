import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { renderList } from './src/listView.js';
import { allGalleries } from './src/galleryView.js';

const readData = () => JSON.parse(readFileSync(new URL('./data/portfolio.json', import.meta.url), 'utf8'));

// Genera HTML real a partir de data/portfolio.json (SEO y accesibilidad, sin depender de JavaScript):
// - la vista lista, dentro de index.html
// - una página por galería del planeta Arte, en /galeria/<id>/
const staticPages = () => ({
  name: 'static-pages',
  transformIndexHtml(html) {
    return html.replace('<!--LIST-->', renderList(readData()));
  },
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const m = req.url.match(/^\/galeria\/([\w-]+)\/?$/);
      const page = m && allGalleries(readData()).find((g) => g.id === m[1]);
      if (!page) return next();
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(page.html);
    });
  },
  generateBundle() {
    for (const g of allGalleries(readData())) {
      this.emitFile({ type: 'asset', fileName: `galeria/${g.id}/index.html`, source: g.html });
    }
  },
});

export default defineConfig({
  base: '/',
  plugins: [staticPages()],
  build: { chunkSizeWarningLimit: 700 }, // Three.js va en su propio archivo y solo se carga en la vista 3D
});

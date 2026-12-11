import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { renderList } from './src/listView.js';

// Escribe la vista lista dentro de index.html al compilar,
// así el contenido es HTML real aunque no se ejecute JavaScript (SEO y accesibilidad).
const prerenderList = () => ({
  name: 'prerender-list',
  transformIndexHtml(html) {
    const data = JSON.parse(readFileSync(new URL('./data/portfolio.json', import.meta.url), 'utf8'));
    return html.replace('<!--LIST-->', renderList(data));
  },
});

export default defineConfig({
  base: '/',
  plugins: [prerenderList()],
  build: { chunkSizeWarningLimit: 700 }, // Three.js va en su propio archivo y solo se carga en la vista 3D
});

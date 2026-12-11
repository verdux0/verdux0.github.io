// Convierte tus imágenes de arte a WebP optimizado y las apunta en data/portfolio.json.
//
// Uso:
//   1. Mete tus fotos (jpg, png, webp, heic...) en arte-originales/<galería>/, por ejemplo arte-originales/graffiti/
//      La carpeta debe llamarse como el "id" de la galería en el JSON (graffiti, tatuaje, logos, dibujos, lettering).
//   2. Ejecuta: npm run images
//   3. Rellena en data/portfolio.json el "alt" (descripción) y el "title" de las imágenes nuevas.
//
// Crea dos versiones de cada una en public/arte/<galería>/: grande (máx. 1600 px) y miniatura (480 px).
// Las imágenes de relleno (las que tienen "TODO" en el título) se quitan de la galería en cuanto hay alguna real.
import sharp from 'sharp';
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { join, parse } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const SRC = join(ROOT, 'arte-originales');
const OUT = join(ROOT, 'public/arte');
const DATA = join(ROOT, 'data/portfolio.json');
const EXT = /\.(jpe?g|png|webp|avif|tiff?|heic|heif)$/i;

const slug = (s) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const data = JSON.parse(readFileSync(DATA, 'utf8'));
const galleries = new Map(
  data.planets.flatMap((p) => p.projects).filter((p) => Array.isArray(p.gallery)).map((p) => [p.id, p]),
);

if (!existsSync(SRC)) {
  console.log('No existe arte-originales/. Créala y mete tus imágenes en subcarpetas por galería.');
  process.exit(0);
}

let added = 0;
for (const dir of readdirSync(SRC, { withFileTypes: true }).filter((d) => d.isDirectory())) {
  const project = galleries.get(dir.name);
  if (!project) {
    console.warn(`⚠ "${dir.name}" no es una galería del JSON (opciones: ${[...galleries.keys()].join(', ')}).`);
    continue;
  }
  mkdirSync(join(OUT, dir.name), { recursive: true });
  for (const file of readdirSync(join(SRC, dir.name)).filter((f) => EXT.test(f)).sort()) {
    const name = slug(parse(file).name);
    const src = `/arte/${dir.name}/${name}.webp`;
    const thumb = `/arte/${dir.name}/${name}-thumb.webp`;
    const input = sharp(join(SRC, dir.name, file)).rotate(); // respeta la orientación de la foto del móvil
    const big = await input.clone().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 78 }).toFile(join(OUT, dir.name, `${name}.webp`));
    await input.clone().resize({ width: 480, height: 360, fit: 'cover' })
      .webp({ quality: 70 }).toFile(join(OUT, dir.name, `${name}-thumb.webp`));

    if (project.gallery.some((im) => im.src === src)) continue; // ya estaba: solo se actualiza el archivo
    project.gallery = project.gallery.filter((im) => !String(im.title).startsWith('TODO'));
    project.gallery.push({ src, thumb, alt: 'TODO: describe la imagen', title: parse(file).name, width: big.width, height: big.height });
    added++;
    console.log(`+ ${dir.name}/${name}.webp (${Math.round(big.size / 1024)} KB)`);
  }
}

writeFileSync(DATA, JSON.stringify(data, null, 2) + '\n');
console.log(added ? `Listo: ${added} imágenes nuevas. Rellena su "alt" en data/portfolio.json.` : 'No había imágenes nuevas.');

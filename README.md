# verdux0.github.io

Mi portfolio como un universo: cada área es un planeta y cada proyecto, un edificio.
Hecho con Three.js + JavaScript sin frameworks + Vite. 100 % estático, publicado en GitHub Pages.

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm run build    # genera dist/
```

Cada push a `main` se publica solo (GitHub Actions → Pages).

## Añadir o cambiar contenido

Todo sale de [`data/portfolio.json`](data/portfolio.json): perfil, planetas, proyectos y diálogo del astronauta.
Añadir un proyecto es añadir un objeto a `projects` de su planeta:

```json
{
  "id": "mi-proyecto",
  "name": "Mi proyecto",
  "what": "Qué es",
  "learned": "Qué aprendí",
  "tech": ["JavaScript"],
  "url": "https://github.com/verdux0/mi-proyecto",
  "building": { "type": "tower" }
}
```

Tipos de edificio: `tower`, `house`, `dome`, `antenna`, `pyramid`, `castle`, `factory`, `camera`, `bookshelf`, `githubBubble` (se definen en `src/three/buildings.js`).
Opcionales en `building`: `color` (cambia el color de acento) `scale` (tamaño; 1 = normal, 1.5 = un 50 % más grande) `rotate` (giro en grados, para poner la fachada de frente) y `plane` (`true` = un avión de papel vuela alrededor).
Los edificios se colocan solos sobre el planeta. Los textos con `TODO` son de relleno.

## Galerías de arte

En el planeta Arte cada edificio es una galería con su propia página (`/galeria/graffiti/`, `/galeria/tatuaje/`...).
Las imágenes viven en el propio repo, en WebP optimizado; las rutas están en el JSON, así que cambiar a otro alojamiento
(Cloudinary, etc.) sería solo cambiar esas rutas.

1. Mete tus fotos en `arte-originales/<galería>/` (por ejemplo `arte-originales/graffiti/`). Esa carpeta no se sube a GitHub.
2. Ejecuta `npm run images`: crea las versiones WebP (grande y miniatura) en `public/arte/` y las añade al JSON.
3. Rellena el `alt` (descripción) y el `title` de cada imagen en `data/portfolio.json`.

Las imágenes actuales son de relleno; desaparecen solas en cuanto añades una real a esa galería.
Para una galería nueva, añade un proyecto con `"gallery": []` al planeta Arte y crea su carpeta.

## Estructura

- `src/listView.js`: vista lista (HTML real; se escribe en `index.html` al compilar, bueno para SEO).
- `src/galleryView.js`: páginas de galería (se generan al compilar).
- `scripts/optimize-images.mjs`: optimiza tus imágenes a WebP.
- `src/three/universe.js`: vista 3D, cambio de planeta con flechas.
- `src/three/Stage.js`: escena, cámara, luces y bucle.
- `src/three/Planet.js`: planeta genérico construido desde los datos.
- `src/three/buildings.js`: edificios low-poly con primitivas.
- `src/three/RotationControls.js`: giro con ratón o dedo, y detección de toques.
- `src/ui/card.js`: cartel de proyecto (lateral en ordenador, hoja inferior en móvil).

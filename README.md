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

Tipos de edificio: `tower`, `house`, `dome`, `antenna`, `pyramid`, `castle`, `factory` (se definen en `src/three/buildings.js`).
Los edificios se colocan solos sobre el planeta. Los textos con `TODO` son de relleno.

## Estructura

- `src/listView.js`: vista lista (HTML real; se escribe en `index.html` al compilar, bueno para SEO).
- `src/three/Stage.js`: escena, cámara, luces y bucle.
- `src/three/Planet.js`: planeta genérico construido desde los datos.
- `src/three/buildings.js`: edificios low-poly con primitivas.
- `src/three/RotationControls.js`: giro con ratón o dedo, y detección de toques.
- `src/ui/card.js`: cartel de proyecto (lateral en ordenador, hoja inferior en móvil).

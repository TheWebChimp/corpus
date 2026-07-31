# Corpus Site + Guía de Uso — Design

## Resumen

Construir una GitHub Page para el corpus de patrones con un catálogo completo navegable de las 8 secciones y ~70 patrones, más una guía de uso explicando cómo bajar patrones a proyectos y cómo contribuir mejoras. Look "perrona, bien espacial": dark, espacioso, glassmorphism.

## Stack

- **Astro 5** como generador estático
- **Tailwind CSS v4** para estilos
- Contenido leído directamente de los markdown existentes del corpus (no duplicado)
- `index.yaml` como fuente de verdad para el catálogo
- GitHub Actions para build + deploy a GitHub Pages
- Zero runtime JS para el contenido — páginas estáticas pre-renderizadas

## Estructura de archivos

```
site/
├── astro.config.mjs          # base: '/corpus/', output static
├── package.json
├── tailwind.config.mjs
├── public/
│   └── favicon.svg
├── scripts/
│   └── build-catalog.mjs     # lee index.yaml + markdown → genera JSON
├── src/
│   ├── layouts/
│   │   ├── Base.astro        # html head, fonts, nav global
│   │   └── Pattern.astro     # layout de página de patrón (markdown renderizado)
│   ├── components/
│   │   ├── Hero.astro
│   │   ├── SectionGrid.astro
│   │   ├── PatternCard.astro
│   │   ├── SearchBar.astro
│   │   ├── Sidebar.astro
│   │   └── StarField.astro   # fondo con estrellas sutiles
│   ├── pages/
│   │   ├── index.astro       # home: hero + grid de secciones + search
│   │   ├── guia.astro        # guía de uso
│   │   ├── sobre.astro       # sobre el corpus
│   │   └── [section]/
│   │       └── [pattern].astro  # página de cada patrón
│   └── styles/
│       └── global.css        # tailwind + tokens + utilidades
```

## Catálogo generado

Un script `build-catalog.mjs` lee `index.yaml` y genera un JSON con la estructura completa:

```json
{
  "sections": [
    {
      "id": "02",
      "title": "Express API",
      "leaves": [
        { "id": "02-22", "label": "Multi-Tenant Data Isolation", "file": "02-express-api/multi-tenant-data-isolation.md", "content": "# ..." }
      ]
    }
  ]
}
```

Astro usa este JSON en build-time para:
1. `index.astro` — renderiza el grid de secciones + cards de patrones
2. Rutas dinámicas `[pattern].astro` — genera una página estática por patrón (getStaticPaths)
3. El contenido markdown se renderiza con `marked` o `markdown-it` (syntax highlighting con highlight.js o Shiki)

## Páginas

### Home (`/`)
- Hero grande: título, tagline, contador de patrones/secciones, CTA a la guía
- SearchBar (client-side, filtra por título/label)
- Grid de 8 secciones, cada una expandible a sus patrones
- Footer con link al repo y al skill

### Guía de uso (`/guia`)
- **Bajar patrones:** cómo copiar un patrón de la página al proyecto, cómo adaptarlo, flujo de consulta con agentes (AGENTS.md/CLAUDE.md snippet)
- **Subir mejoras:** cómo contribuir (branchear, editar markdown, commit, PR), criterios de extracción
- Code snippets de ejemplo (snippet para AGENTS.md, comandos git)

### Sobre (`/sobre`)
- Origen: 4 proyectos (Scarlett, Jom, Centurion, SirDashboard)
- Filosofía: solo patrones reutilizables, código real, comparación de variantes
- Tabla de secciones con conteo de patrones

### Patrón (`/[section]/[pattern]`)
- Sidebar con el índice del catálogo (navegación entre patrones)
- Contenido markdown renderizado
- Breadcrumb (sección → patrón)
- CTA "Copiar patrón" / link al archivo raw en GitHub

## Look & feel

- **Dark espacial:** fondo con gradientes deep-space (violeta `#0b0716` → navy `#0d1226`), micro-estrellas sutiles (canvas o CSS radial-gradients), glassmorphism en cards (`backdrop-blur` + borde sutil)
- **Espacioso:** max-width ~72rem, padding generoso (py-24 en secciones), tipografía grande (display headings)
- **Tipografía:** font-display (ej. "Space Grotesk") + font-body (ej. "Inter")
- **Accentos:** violeta/cian como accent colors
- **Responsive:** mobile-first, sidebar colapsable en mobile

## GitHub Actions

Workflow en `.github/workflows/deploy.yml`:
- Trigger: push a `main`
- Jobs: setup node 22 → yarn install en `site/` → `astro build` → deploy a GitHub Pages con `actions/deploy-pages`
- Output: `site/dist`
- Configurar Pages: source = GitHub Actions

## Consideraciones

- Repo **privado**: GitHub Pages en repos privados requiere **GitHub Pro**. Si no, el build funciona local (`npm run preview`) o mover a repo público.
- Todos los textos en español (acorde al corpus).
- No duplicar contenido: los markdown del corpus son la fuente; el sitio solo los renderiza.
- `astro.config.mjs` con `base: '/corpus/'` para servir bajo la URL de Pages.

## Criterios de éxito

1. `yarn build` en `site/` genera todas las páginas sin error
2. Home lista las 8 secciones con sus patrones desde `index.yaml`
3. Cada patrón navegable con su contenido renderizado
4. Búsqueda filtra el catálogo
5. Guía de uso cubre bajar + contribuir
6. Workflow deploy pasa y publica

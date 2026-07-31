# Corpus Site + Guía de Uso Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir una GitHub Page "perrona, bien espacial" (dark, glassmorphism, espacioso) que cataloga los ~70 patrones del corpus y documenta cómo usarlos y contribuir.

**Architecture:** Astro 5 como generador estático en `site/`. El catálogo se genera en build-time leyendo `index.yaml` + los markdown del corpus (única fuente, sin duplicar). El contenido markdown se renderiza con `marked` + syntax highlighting con `highlight.js`. Deploy via GitHub Actions a Pages con `base: '/corpus/'`.

**Tech Stack:** Astro 5, Tailwind CSS v4 (via `@tailwindcss/vite`), js-yaml, marked, highlight.js, GitHub Actions.

## Global Constraints

- Contenido del corpus es la única fuente — el sitio NO duplica texto de patrones, solo lo renderiza
- Todos los textos en español
- `astro.config.mjs` con `base: '/corpus/'` (Pages bajo subpath del org)
- Cero runtime JS para el contenido; el único JS client-side es el buscador y el toggle de sidebar
- Dark theme: fondo deep-space `#0b0716`→`#0d1226`, glassmorphism, tipografía Space Grotesk + Inter
- El `index.yaml` mapea file paths relativos a la raíz del corpus (`../<file>` desde `site/`)

---

### Task 1: Scaffold del sitio (config + layouts base)

**Files:**
- Create: `site/package.json`
- Create: `site/astro.config.mjs`
- Create: `site/tsconfig.json`
- Create: `site/src/styles/global.css`
- Create: `site/src/layouts/Base.astro`
- Create: `site/public/favicon.svg`
- Create: `site/.gitignore`

**Interfaces:**
- Consumes: nada
- Produces: layout `Base` con slot `{title}` que cualquier página importa; `global.css` con los tokens Tailwind (fonts, colores); script `dev`/`build`/`preview` en package.json

- [ ] **Step 1: Crear `site/package.json`**

```json
{
  "name": "corpus-site",
  "type": "module",
  "private": true,
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "check": "astro check"
  },
  "dependencies": {
    "astro": "^5.0.0",
    "@tailwindcss/vite": "^4.0.0",
    "tailwindcss": "^4.0.0",
    "js-yaml": "^4.1.0",
    "marked": "^15.0.0",
    "highlight.js": "^11.10.0"
  }
}
```

- [ ] **Step 2: Crear `site/astro.config.mjs`**

```js
// @ts-check
import { defineConfig } from 'astro/config'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  site: 'https://thewebchimp.github.io',
  base: '/corpus',
  vite: {
    plugins: [tailwindcss()],
  },
})
```

- [ ] **Step 3: Crear `site/tsconfig.json`**

```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"]
}
```

- [ ] **Step 4: Crear `site/src/styles/global.css`** (Tailwind v4 CSS-first con tokens custom)

```css
@import "tailwindcss";

@theme {
  --font-display: "Space Grotesk", "system-ui", sans-serif;
  --font-body: "Inter", "system-ui", sans-serif;
  --color-space-950: #07040f;
  --color-space-900: #0b0716;
  --color-space-800: #0d1226;
  --color-space-700: #1a1440;
  --color-nebula-400: #a78bfa;
  --color-nebula-500: #8b5cf6;
  --color-cosmic-400: #22d3ee;
}

html {
  scroll-behavior: smooth;
}

body {
  font-family: var(--font-body);
  background-color: var(--color-space-900);
  background-image:
    radial-gradient(ellipse at 20% 0%, rgba(139, 92, 246, 0.18), transparent 60%),
    radial-gradient(ellipse at 80% 20%, rgba(34, 211, 238, 0.10), transparent 55%),
    radial-gradient(2px 2px at 10% 30%, rgba(255,255,255,0.35), transparent),
    radial-gradient(1px 1px at 22% 65%, rgba(255,255,255,0.25), transparent),
    radial-gradient(1.5px 1.5px at 40% 15%, rgba(255,255,255,0.2), transparent),
    radial-gradient(1px 1px at 60% 45%, rgba(255,255,255,0.25), transparent),
    radial-gradient(2px 2px at 75% 25%, rgba(255,255,255,0.18), transparent),
    radial-gradient(1px 1px at 85% 70%, rgba(255,255,255,0.22), transparent),
    radial-gradient(1.5px 1.5px at 30% 85%, rgba(255,255,255,0.15), transparent);
  background-attachment: fixed;
  color: #e5e7eb;
}

.glass {
  background: rgba(255, 255, 255, 0.04);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

pre {
  background: rgba(7, 4, 15, 0.9) !important;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 0.75rem;
  padding: 1rem;
  overflow-x: auto;
  font-size: 0.85rem;
  line-height: 1.6;
}

code {
  font-family: "JetBrains Mono", monospace;
}

.markdown-body h1, .markdown-body h2, .markdown-body h3 {
  font-family: var(--font-display);
  color: #f3f4f6;
  margin-top: 2rem;
  margin-bottom: 0.75rem;
  font-weight: 700;
}

.markdown-body h1 { font-size: 1.875rem; }
.markdown-body h2 { font-size: 1.4rem; }
.markdown-body h3 { font-size: 1.15rem; }

.markdown-body p, .markdown-body li {
  color: #c7cbd4;
  line-height: 1.75;
  margin-bottom: 0.75rem;
}

.markdown-body a {
  color: var(--color-cosmic-400);
  text-decoration: underline;
}

.markdown-body table {
  width: 100%;
  border-collapse: collapse;
  margin: 1rem 0;
  font-size: 0.875rem;
}

.markdown-body th, .markdown-body td {
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 0.5rem 0.75rem;
  text-align: left;
}

.markdown-body th { background: rgba(255, 255, 255, 0.05); }
```

- [ ] **Step 5: Crear `site/src/layouts/Base.astro`**

```astro
---
interface Props {
  title: string
  description?: string
}
const { title, description } = Astro.props
const desc = description ?? 'Corpus de patrones Nuxt+Express — catálogo y guía de uso'
---

<!doctype html>
<html lang="es" class="scroll-smooth">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content={desc} />
    <title>{title} · Corpus</title>
    <link rel="icon" type="image/svg+xml" href="/corpus/favicon.svg" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
      rel="stylesheet"
    />
    <link
      rel="stylesheet"
      href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.10.0/styles/github-dark.min.css"
    />
    <link rel="stylesheet" href="/corpus/styles/global.css" />
  </head>
  <body class="min-h-screen antialiased">
    <nav class="fixed top-0 z-50 w-full border-b border-white/10 bg-space-900/70 backdrop-blur-md">
      <div class="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <a href="/corpus/" class="font-display text-lg font-bold tracking-tight text-white">
          <span class="text-nebula-400">✦</span> Corpus
        </a>
        <div class="flex items-center gap-6 text-sm text-gray-300">
          <a href="/corpus/" class="hover:text-white">Catálogo</a>
          <a href="/corpus/guia" class="hover:text-white">Guía</a>
          <a href="/corpus/sobre" class="hover:text-white">Sobre</a>
        </div>
      </div>
    </nav>
    <main class="pt-16">
      <slot />
    </main>
    <footer class="border-t border-white/10 py-10">
      <div class="mx-auto max-w-6xl px-6 text-center text-sm text-gray-500">
        <p>Corpus de patrones Nuxt+Express — extraído de Scarlett, Jom, Centurion y SirDashboard</p>
        <a
          href="https://github.com/TheWebChimp/corpus"
          class="mt-2 inline-block text-cosmic-400 hover:underline"
        >github.com/TheWebChimp/corpus</a>
      </div>
    </footer>
  </body>
</html>
```

- [ ] **Step 6: Crear `site/public/favicon.svg`**

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#a78bfa"/>
      <stop offset="1" stop-color="#22d3ee"/>
    </linearGradient>
  </defs>
  <rect width="100" height="100" rx="24" fill="#0b0716"/>
  <text x="50" y="68" font-family="sans-serif" font-size="52" font-weight="bold" text-anchor="middle" fill="url(#g)">✦</text>
</svg>
```

- [ ] **Step 7: Crear `site/.gitignore`**

```
node_modules/
dist/
.astro/
```

- [ ] **Step 8: Instalar y verificar que builda un placeholder**

Run en `D:\Work\chimpdeas\corpus\site`:
```bash
yarn install
yarn build
```
Expected: build exit 0 con output `dist/` generado (sin pages aún, base layout compila).

- [ ] **Step 9: Commit**

```bash
git add site/
git commit -m "feat(site): scaffold Astro + Tailwind v4 con base layout y tokens espaciales"
```

---

### Task 2: Librería de catálogo (parseo de index.yaml + markdown)

**Files:**
- Create: `site/src/lib/catalog.mjs`
- Create: `site/src/lib/renderMarkdown.mjs`

**Interfaces:**
- Consumes: nada (lee `../../index.yaml` y `../../` markdown relativo a la raíz del corpus)
- Produces:
  - `catalog.sections` — array `{ id, title, leaves: [{ id, label, file, slug, content, raw }] }`
  - `catalog.stats` — `{ sections: n, patterns: n }`
  - `renderMarkdown(md: string): string` — HTML con code highlighting
  - helper `slugify(label: string): string`

- [ ] **Step 1: Crear `site/src/lib/catalog.mjs`**

```js
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import yaml from 'js-yaml'

const siteDir = path.dirname(fileURLToPath(import.meta.url)) // site/src/lib
const corpusRoot = path.resolve(siteDir, '../../..') // raíz del corpus

export function slugify(label) {
  return label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export function getCatalog() {
  const raw = readFileSync(path.join(corpusRoot, 'index.yaml'), 'utf8')
  const doc = yaml.load(raw)
  const sections = (doc.sections ?? []).map((s) => {
    const leaves = (s.leaves ?? []).map((l) => {
      const filePath = path.join(corpusRoot, l.file)
      let content = ''
      let raw = ''
      try {
        raw = readFileSync(filePath, 'utf8')
        content = raw
      } catch {
        content = `_No se encontró ${l.file}_`
      }
      return {
        id: l.id,
        label: l.label,
        file: l.file,
        slug: slugify(l.label),
        content,
      }
    })
    return { id: s.id, title: s.title, leaves }
  })

  const stats = {
    sections: sections.length,
    patterns: sections.reduce((n, s) => n + (s.leaves?.length ?? 0), 0),
  }
  return { sections, stats }
}
```

- [ ] **Step 2: Crear `site/src/lib/renderMarkdown.mjs`**

```js
import { marked } from 'marked'
import hljs from 'highlight.js'

marked.setOptions({
  highlight(code, lang) {
    if (lang && hljs.getLanguage(lang)) {
      return hljs.highlight(code, { language: lang }).value
    }
    return hljs.highlightAuto(code).value
  },
})

export function renderMarkdown(md) {
  return marked.parse(md, { async: false })
}
```

> Nota: `marked` v15 no usa la opción `highlight` deprecada; en su lugar se usa `marked-highlight`. **Instalar `marked-highlight`** y usar `marked.use(markedHighlight({ langPrefix: 'hljs language-', highlight(code, lang) { ... } }))`. Ajustar el código de arriba en ese caso.

- [ ] **Step 3: Verificar parseo con un script rápido**

Run en `D:\Work\chimpdeas\corpus\site`:
```bash
node -e "import('./src/lib/catalog.mjs').then(m => console.log(JSON.stringify(m.getCatalog().stats)))"
```
Expected: `{"sections":8,"patterns":70}` (o el conteo real del index).

- [ ] **Step 4: Commit**

```bash
git add site/src/lib
git commit -m "feat(site): catálogo desde index.yaml + render de markdown"
```

---

### Task 3: Home + catálogo navegable + buscador

**Files:**
- Create: `site/src/pages/index.astro`
- Create: `site/src/components/SectionGrid.astro`
- Create: `site/src/components/PatternCard.astro`
- Create: `site/src/components/SearchBar.astro`

**Interfaces:**
- Consumes: `getCatalog()` y `slugify()` de Task 2
- Produces: página `/` con hero, buscador client-side, grid de 8 secciones con cards de patrones

- [ ] **Step 1: Crear `site/src/components/PatternCard.astro`**

```astro
---
import { slugify } from '../lib/catalog.mjs'
interface Props {
  sectionId: string
  id: string
  label: string
  file: string
}
const { sectionId, id, label, file } = Astro.props
const href = `/corpus/${sectionId}/${slugify(label)}`
---

<a href={href} class="glass group block rounded-xl p-5 transition duration-200 hover:-translate-y-0.5 hover:border-nebula-400/40">
  <div class="flex items-center justify-between">
    <span class="font-mono text-xs text-gray-500">{id}</span>
    <span class="text-nebula-400 opacity-0 transition group-hover:opacity-100">→</span>
  </div>
  <h3 class="mt-2 font-display font-semibold text-white group-hover:text-nebula-400">{label}</h3>
  <p class="mt-1 truncate font-mono text-xs text-gray-500">{file}</p>
</a>
```

- [ ] **Step 2: Crear `site/src/components/SectionGrid.astro`**

```astro
---
import { getCatalog, slugify } from '../lib/catalog.mjs'
import PatternCard from './PatternCard.astro'
const { sections } = getCatalog()
---

{
  sections.map((section) => (
    <section class="mb-16">
      <div class="mb-6 flex items-baseline gap-4">
        <span class="font-display text-3xl font-bold text-white">{section.title}</span>
        <span class="font-mono text-sm text-gray-500">{section.leaves.length} patrones</span>
      </div>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {section.leaves.map((leaf) => (
          <PatternCard
            sectionId={section.id}
            id={leaf.id}
            label={leaf.label}
            file={leaf.file}
          />
        ))}
      </div>
    </section>
  ))
}
```

- [ ] **Step 3: Crear `site/src/components/SearchBar.astro`** (filtra cards client-side)

```astro
<div class="relative mx-auto max-w-xl">
  <input
    id="pattern-search"
    type="search"
    placeholder="Buscar patrón… (ej. auth, prisma, testing)"
    class="glass w-full rounded-full px-6 py-3 pl-12 text-sm text-white placeholder-gray-500 outline-none focus:border-nebula-400/50"
  />
  <span class="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-gray-500">⌕</span>
</div>

<script>
  const input = document.getElementById('pattern-search')
  input.addEventListener('input', () => {
    const q = input.value.toLowerCase().trim()
    const cards = document.querySelectorAll('[data-searchable]')
    for (const card of cards) {
      const haystack = (card.getAttribute('data-search') ?? '').toLowerCase()
      card.style.display = haystack.includes(q) ? '' : 'none'
    }
  })
</script>
```

- [ ] **Step 4: Actualizar `PatternCard.astro`** para que soporte el buscador (añadir atributos)

Añadir en el elemento raíz:
```astro
data-searchable
data-search={`${id} ${label} ${file}`}
```

- [ ] **Step 5: Crear `site/src/pages/index.astro`**

```astro
---
import Base from '../layouts/Base.astro'
import { getCatalog } from '../lib/catalog.mjs'
import SectionGrid from '../components/SectionGrid.astro'
import SearchBar from '../components/SearchBar.astro'
const { stats } = getCatalog()
---

<Base title="Catálogo">
  <div class="mx-auto max-w-6xl px-6">
    <section class="py-24 text-center">
      <h1 class="font-display text-5xl font-bold tracking-tight text-white md:text-7xl">
        Patrones que <span class="bg-gradient-to-r from-nebula-400 to-cosmic-400 bg-clip-text text-transparent">ya resolvimos</span>
      </h1>
      <p class="mx-auto mt-6 max-w-2xl text-lg text-gray-400">
        {stats.patterns} patrones extraídos de {stats.sections} áreas de proyectos Nuxt+Express reales.
        Código probado, comparación de variantes y recomendación del estándar.
      </p>
      <div class="mt-10">
        <SearchBar />
      </div>
      <div class="mt-10 flex flex-wrap justify-center gap-4 text-sm">
        <a href="/corpus/guia" class="rounded-full bg-nebula-500 px-6 py-2.5 font-semibold text-white transition hover:bg-nebula-400">
          ¿Cómo lo uso?
        </a>
        <a href="https://github.com/TheWebChimp/corpus" class="glass rounded-full px-6 py-2.5 text-gray-300 hover:text-white">
          Ver repo →
        </a>
      </div>
    </section>
    <div class="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
      <div class="glass rounded-xl p-5 text-center">
        <p class="font-display text-3xl font-bold text-nebula-400">{stats.patterns}</p>
        <p class="text-sm text-gray-500">Patrones</p>
      </div>
      <div class="glass rounded-xl p-5 text-center">
        <p class="font-display text-3xl font-bold text-cosmic-400">{stats.sections}</p>
        <p class="text-sm text-gray-500">Secciones</p>
      </div>
      <div class="glass rounded-xl p-5 text-center">
        <p class="font-display text-3xl font-bold text-white">4</p>
        <p class="text-sm text-gray-500">Proyectos</p>
      </div>
      <div class="glass rounded-xl p-5 text-center">
        <p class="font-display text-3xl font-bold text-white">100%</p>
        <p class="text-sm text-gray-500">Código real</p>
      </div>
    </div>
    <SectionGrid />
  </div>
</Base>
```

- [ ] **Step 6: Verificar build + conteo**

Run en `site/`:
```bash
yarn build
```
Expected: build OK, `dist/index.html` existe. Chequear que el catálogo numere 8 secciones.

- [ ] **Step 7: Commit**

```bash
git add site/src
git commit -m "feat(site): home con hero, buscador y grid de secciones"
```

---

### Task 4: Páginas de patrón con sidebar

**Files:**
- Create: `site/src/pages/[section]/[pattern].astro`
- Create: `site/src/components/Sidebar.astro`

**Interfaces:**
- Consumes: `getCatalog()`, `slugify()`, `renderMarkdown()` de Task 2
- Produces: ruta dinámica `/corpus/:section/:pattern` — una página estática por patrón

- [ ] **Step 1: Crear `site/src/components/Sidebar.astro`**

```astro
---
import { getCatalog, slugify } from '../lib/catalog.mjs'
interface Props {
  currentSectionId?: string
  currentSlug?: string
}
const { currentSectionId, currentSlug } = Astro.props
const { sections } = getCatalog()
---

<aside class="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2">
  {sections.map((s) => (
    <div class="mb-4">
      <p class="mb-1 font-display text-xs font-semibold uppercase tracking-wider text-gray-500">{s.title}</p>
      <ul class="space-y-0.5">
        {s.leaves.map((l) => {
          const slug = slugify(l.label)
          const isCurrent = s.id === currentSectionId && slug === currentSlug
          return (
            <li>
              <a
                href={`/corpus/${s.id}/${slug}`}
                class:list={[
                  'block rounded px-2 py-1 text-sm',
                  isCurrent
                    ? 'bg-nebula-500/20 font-semibold text-nebula-400'
                    : 'text-gray-400 hover:text-white',
                ]}
              >{l.label}</a>
            </li>
          )
        })}
      </ul>
    </div>
  ))}
</aside>
```

- [ ] **Step 2: Crear `site/src/pages/[section]/[pattern].astro`**

```astro
---
import Base from '../../layouts/Base.astro'
import Sidebar from '../../components/Sidebar.astro'
import { getCatalog, slugify } from '../../lib/catalog.mjs'
import { renderMarkdown } from '../../lib/renderMarkdown.mjs'

const { sections } = getCatalog()
const all = sections.flatMap((s) =>
  s.leaves.map((l) => ({ section: s, leaf: l, slug: slugify(l.label) }))
)

export function getStaticPaths() {
  return all.map(({ section, leaf, slug }) => ({
    params: { section: section.id, pattern: slug },
    props: { section, leaf },
  }))
}

const { section, leaf } = Astro.props
const html = renderMarkdown(leaf.content)
---

<Base title={leaf.label} description={`Patrón ${leaf.id}: ${leaf.label}`}>
  <div class="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-12 lg:grid-cols-[280px_1fr]">
    <div class="hidden lg:block">
      <Sidebar currentSectionId={section.id} currentSlug={slugify(leaf.label)} />
    </div>
    <article class="min-w-0">
      <nav class="mb-6 flex items-center gap-2 text-sm text-gray-500">
        <a href="/corpus/" class="hover:text-white">Catálogo</a>
        <span>/</span>
        <a href={`/corpus/${section.id}`} class="hover:text-white">{section.title}</a>
        <span>/</span>
        <span class="text-gray-300">{leaf.label}</span>
      </nav>
      <div class="mb-6 flex items-center justify-between">
        <div>
          <h1 class="font-display text-3xl font-bold text-white md:text-4xl">{leaf.label}</h1>
          <p class="mt-2 font-mono text-xs text-gray-500">{leaf.id} · {leaf.file}</p>
        </div>
        <a
          href={`https://raw.githubusercontent.com/TheWebChimp/corpus/main/${leaf.file}`}
          class="glass shrink-0 rounded-full px-4 py-2 text-sm text-gray-300 hover:text-white"
          target="_blank"
        >Ver raw ↗</a>
      </div>
      <div class="markdown-body" set:html={html} />
    </article>
  </div>
</Base>
```

- [ ] **Step 3: Verificar build — todas las rutas se generan**

Run en `site/`:
```bash
yarn build
```
Expected: `dist/[section]/[pattern]/index.html` para cada patrón (contar ~70).

- [ ] **Step 4: Commit**

```bash
git add site/src
git commit -m "feat(site): páginas estáticas por patrón con sidebar de navegación"
```

---

### Task 5: Páginas Guía y Sobre

**Files:**
- Create: `docs/GUIA.md` (raíz del repo — guía de uso, consumible tanto por devs como por el sitio)
- Create: `site/src/pages/guia.astro`
- Create: `site/src/pages/sobre.astro`

**Interfaces:**
- Consumes: `getCatalog()` para stats; `renderMarkdown()` para renderizar `docs/GUIA.md` en `/guia`
- Produces: `/guia` y `/sobre`

- [ ] **Step 1: Crear `docs/GUIA.md`**

Contenido en español cubriendo:
1. **Cómo bajar patrones a un proyecto**: copiar de la página del patrón o del archivo raw; adaptar a la versión del stack; verificar con lint/tests del proyecto destino.
2. **Cómo consultar desde un agente**: snippet para AGENTS.md/CLAUDE.md (leer sección relevante antes de implementar); apuntar al path del corpus clonado.
3. **Cómo contribuir mejoras**: clonar el repo, hacer checkout a branch, editar el markdown o añadir nuevo patrón, registrar el leaf en `index.yaml`, commit + PR. Criterios: solo patrones reutilizables (no dominio-específicos), código real, comparación de variantes + recomendación.
4. **Snippet de ejemplo** del bloque AGENTS.md:

```markdown
## Stack y patrones
Antes de implementar una feature, consultá el corpus de patrones:
- Repo: github.com/TheWebChimp/corpus
- Local (clonado): <path>/corpus/
- Leé la sección relevante (02-express-api, 03-nuxt, 04-prisma…) y seguí el patrón estandarizado.
```

- [ ] **Step 2: Crear `site/src/pages/guia.astro`**

```astro
---
import Base from '../layouts/Base.astro'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { renderMarkdown } from '../lib/renderMarkdown.mjs'

const guidePath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../docs/GUIA.md')
const html = renderMarkdown(readFileSync(guidePath, 'utf8'))
---

<Base title="Guía de uso">
  <div class="mx-auto max-w-3xl px-6 py-16">
    <h1 class="font-display text-4xl font-bold text-white">Guía de uso</h1>
    <p class="mt-3 text-gray-400">Cómo bajar patrones a tus proyectos, consultarlos desde un agente y contribuir mejoras.</p>
    <div class="markdown-body mt-10" set:html={html} />
  </div>
</Base>
```

- [ ] **Step 3: Crear `site/src/pages/sobre.astro`**

```astro
---
import Base from '../layouts/Base.astro'
import { getCatalog } from '../lib/catalog.mjs'
const { stats } = getCatalog()
const projects = [
  { name: 'Scarlett', desc: 'App de tareas/proyectos con API Express + dashboard Nuxt' },
  { name: 'Jom', desc: 'Dashboard Nuxt con auth JWT robusta' },
  { name: 'Centurion', desc: 'CRM inmobiliario multi-tenant (franquicias)' },
  { name: 'SirDashboard', desc: 'Panel inmobiliario con IA, sincronización y artifacts' },
]
---

<Base title="Sobre el corpus">
  <div class="mx-auto max-w-3xl px-6 py-16">
    <h1 class="font-display text-4xl font-bold text-white">Sobre el corpus</h1>
    <p class="mt-4 text-gray-400">
      Una base de conocimiento de patrones estandarizados para proyectos Nuxt+Express con Prisma + MySQL,
      extraída de código real que ya corre en producción.
    </p>
    <h2 class="mt-12 font-display text-2xl font-bold text-white">Proyectos de origen</h2>
    <div class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
      {projects.map((p) => (
        <div class="glass rounded-xl p-5">
          <h3 class="font-display font-semibold text-white">{p.name}</h3>
          <p class="mt-1 text-sm text-gray-400">{p.desc}</p>
        </div>
      ))}
    </div>
    <h2 class="mt-12 font-display text-2xl font-bold text-white">Filosofía</h2>
    <ul class="mt-4 list-disc space-y-2 pl-5 text-gray-400">
      <li>Solo patrones <strong class="text-white">reutilizables</strong> — nada de dominio-específico sin valor</li>
      <li><strong class="text-white">Código real</strong> de producción, no ejemplos inventados</li>
      <li>Comparación de <strong class="text-white">variantes</strong> entre proyectos + una recomendación</li>
      <li><strong class="text-white">{stats.patterns} patrones</strong> en {stats.sections} secciones</li>
    </ul>
  </div>
</Base>
```

- [ ] **Step 4: Verificar build completo**

Run en `site/`:
```bash
yarn build
```
Expected: exit 0, todas las rutas (`/`, `/guia`, `/sobre`, ~70 patrones) generadas.

- [ ] **Step 5: Commit**

```bash
git add docs/GUIA.md site/src
git commit -m "feat(site): páginas guía y sobre + docs/GUIA.md"
```

---

### Task 6: Deploy a GitHub Pages

**Files:**
- Create: `.github/workflows/deploy.yml`

**Interfaces:**
- Consumes: build de `site/`
- Produces: workflow que publica `site/dist` a GitHub Pages

- [ ] **Step 1: Crear `.github/workflows/deploy.yml`**

```yaml
name: Deploy corpus site

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - name: Install & build
        working-directory: site
        run: |
          corepack enable
          yarn install --immutable
          yarn build
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: site/dist
      - name: Deploy
        id: deployment
        uses: actions/deploy-pages@v4
```

> Nota: `yarn install --immutable` requiere un `yarn.lock` en `site/`. Si falla, usar `yarn install --mode=skip-build` o commitear el `yarn.lock` generado en Task 1.

- [ ] **Step 2: Commitear `site/yarn.lock` si no está ignorado y commit**

```bash
git add .github/workflows/deploy.yml site/yarn.lock
git commit -m "ci: deploy a GitHub Pages con Actions"
```

- [ ] **Step 3: Push y verificar**

```bash
git push
```
Expected: workflow corre en GitHub. Configurar en el repo: Settings → Pages → Source: GitHub Actions. URL final: `https://thewebchimp.github.io/corpus/`

---

### Task 7: Puesta en marcha local + smoke test

**Files:** ninguno nuevo

- [ ] **Step 1: Correr preview local**

Run en `site/`:
```bash
yarn preview
```
Expected: sirve el build en `http://localhost:4321/corpus/`. Verificar: home carga, buscador filtra, navegación a 2-3 patrones, guía y sobre.

- [ ] **Step 2: Verificar responsive básico**

Redimensionar a mobile: sidebar oculta (link "Ver raw" y breadcrumb intactos), grid pasa a 1 columna.

- [ ] **Step 3: Commit final si hay fixes**

```bash
git add -A
git commit -m "chore(site): smoke test local"
```

# Guía de uso del Corpus

Base de conocimiento de patrones estandarizados para proyectos Nuxt+Express con Prisma + MySQL. Extraído de código real de producción de Scarlett, Jom, Centurion y SirDashboard.

## 1. Cómo bajar un patrón a tu proyecto

1. **Navegá el catálogo** — buscá el patrón que necesitás (auth, prisma, testing, etc.).
2. **Copiá el código** — cada patrón incluye el código real, no ejemplos inventados.
3. **Adaptalo a tu contexto** — los fragmentos vienen de proyectos reales con sus propios nombres de dominio (ej. `franquicia`, `artifact`). Renombrá lo que aplique a tu proyecto.
4. **Verificá en tu entorno** — corré el lint y los tests de tu proyecto después de integrar el patrón. El patrón estandarizado es una guía, no un reemplazo ciego de tu código.

**Tips:**
- Revisá si tu versión de la dependencia cambió (ej. Express 5 vs 4, Tailwind v3 vs v4).
- Los patrones mencionan la fuente en comentarios — si encontrás un bug, contribuilo (sección 3).

## 2. Cómo consultarlo desde un agente (CLAUDE.md / AGENTS.md)

El corpus está pensado para que tus agentes de desarrollo lo consulten antes de implementar. Agregá un bloque a tu `CLAUDE.md` o `AGENTS.md`:

```markdown
## Stack y patrones

Antes de implementar una feature, consultá el corpus de patrones del equipo:
- Repo: https://github.com/TheWebChimp/corpus
- Local (clonado): <path>/corpus/
- Leé la sección relevante (01-monorepo, 02-express-api, 03-nuxt, 04-prisma, 05-shared-packages, 06-testing, 08-vue-components) y seguí el patrón estandarizado.
- Si el patrón no existe y diseñás uno nuevo reutilizable, proponelo como PR (sección 3).
```

Cloná el repo en un lugar estable y referenciá esa ruta en todos tus proyectos.

## 3. Cómo contribuir una mejora

### Agregar o mejorar un patrón

1. **Cloná el repo:**

```bash
git clone git@github.com:TheWebChimp/corpus.git
cd corpus
```

2. **Creá un branch:**

```bash
git checkout -b feat/nuevo-patron
```

3. **Editá el markdown** — si es un patrón existente, mejoralo en su archivo. Si es nuevo:
   - Creá el archivo en la sección correspondiente (ej. `02-express-api/mi-patron.md`)
   - Registralo en `index.yaml` con un nuevo id secuencial de la sección
   - El sitio se actualiza automáticamente (lee `index.yaml`)

4. **Commit + PR:**

```bash
git add .
git commit -m "feat(02-express-api): nuevo patrón de X"
git push origin feat/nuevo-patron
```

### Criterios de aceptación

| ✅ Se acepta | ❌ Se rechaza |
|---|---|
| Patrón reutilizable entre proyectos del stack | Lógica específica de un dominio (ej. cálculo de comisiones de un cliente) |
| Código real de producción | Ejemplos inventados o "nice to have" |
| Comparación de variantes + recomendación clara | Documentación sin código o decisión tomada |
| Con tests cuando el patrón es lógica pura | Patrones que solo aplican a una versión antigua del stack |

### Estructura recomendada de un patrón

```
# Nombre del Patrón
## Problema que resuelve (2-3 líneas)
## Código real (el fragmento extraído)
## Variantes encontradas (opcional, tabla)
## Cuándo usarlo (y cuándo NO)
```

## 4. Comandos útiles

| Acción | Comando |
|---|---|
| Correr el sitio localmente | `cd site && yarn dev` |
| Build del sitio | `cd site && yarn build` |
| Verificar catálogo | `node -e "import('./site/src/lib/catalog.mjs').then(m => console.log(m.getCatalog().stats))"` |
| Deploy (automático) | push a `main` |

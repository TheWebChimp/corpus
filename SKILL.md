---
name: corpus-nuxt-express
description: Patrones estandarizados extraídos de proyectos Nuxt+Express reales (Scarlett, Jom, Centurion, SirDashboard). Úsalo cuando trabajes en proyectos Nuxt+Express con Prisma + MySQL para evitar reinventar patrones ya resueltos en otros proyectos. Triggers: "nuevo proyecto nuxt", "agregar auth a la api", "configurar turbo", "setup de prisma", "patrón de pruebas", "cómo hacemos X acá".
---

# Corpus Nuxt+Express

Base de conocimiento de patrones estandarizados para proyectos Nuxt+Express con Prisma + MySQL. Extraído de 4 proyectos reales: Scarlett, Jom, Centurion y SirDashboard.

## Cuándo usarlo

Cargá este skill cuando el usuario mencione o trabaje sobre proyectos Nuxt+Express con stack:

- **Backend:** Express 5 + Prisma + MySQL + Zod + Pino
- **Frontend:** Nuxt 3 SPA + Tailwind + shadcn-vue + Pinia/useState
- **Monorepo:** Yarn 4 berry + Turbo / Concurrently
- **Deploy:** PM2 ecosystem

## Cómo usarlo

Leé la sección relevante según lo que estés haciendo:

| Si necesitas... | Leé |
|----------------|-----|
| Setear el monorepo | `01-monorepo/README.md` |
| Configurar Turbo | `01-monorepo/turbo-setup.md` |
| Crear la API Express | `02-express-api/README.md` |
| Agregar auth JWT | `02-express-api/auth.md` |
| Manejo de errores | `02-express-api/error-handling.md` |
| Validación con Zod | `02-express-api/validation.md` |
| Configurar Nuxt | `03-nuxt/nuxt-config.md` |
| Auth flow frontend | `03-nuxt/auth-flow.md` |
| State management | `03-nuxt/state-management.md` |
| Setup de Prisma | `04-prisma/README.md` |
| Patrones de schema | `04-prisma/schema-patterns.md` |
| Testing con Vitest | `06-testing/vitest-config.md` |
| Seguridad en tests | `06-testing/safety.md` |
| PM2 ecosystem | `07-deployment/ecosystem-config.md` |

Cada archivo incluye código real extraído de los 4 proyectos, comparación de variantes y recomendación del patrón estandarizado.

## Integración con knowledge-bridge

Este corpus también está indexado en knowledge-bridge para consultas RAG. Podés consultarlo con:

```
POST /query
{ "agent": "nuxt-express", "question": "¿cómo configuro auth JWT?" }
```

## Ubicación

`D:\Work\chimpdeas\corpus\`

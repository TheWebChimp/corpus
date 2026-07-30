# Corpus Nuxt+Express — Standardized Patterns

**Date:** 2026-07-29
**Status:** Approved
**Source projects:** Scarlett, Jom, Centurion, SirDashboard
**Storage:** `D:\Work\chimpdeas\corpus\`

## Goal

Extract, standardize, and store the common architecture patterns across four Nuxt+Express monorepo projects so agents can reuse them instead of re-solving the same problems. The corpus is both human-readable (markdown skill) and machine-indexable (knowledge-bridge RAG).

## Approach

Single-directory corpus under `D:\Work\chimpdeas\corpus\` organized by domain. Each domain is a numbered folder with a `README.md` overview and focused files per sub-topic. An `index.yaml` maps the taxonomy for knowledge-bridge ingestion.

### Directory structure

```
corpus/
├── index.yaml                 # Taxonomy for KB ingestion + agent navigation
├── 01-monorepo/
│   ├── README.md              # Overview: when to use Turbo vs Concurrently
│   ├── turbo-setup.md         # turbo.json, task definitions, outputs
│   ├── concurrently-setup.md  # concurrently scripts for 2-app repos
│   ├── package-manager.md     # Yarn 4 berry config, .yarnrc.yml, nodeLinker
│   └── scripts-convention.md  # Standard dev/build/db scripts per project
├── 02-express-api/
│   ├── README.md              # Scaffold overview (app.js, server.js, src/ layout)
│   ├── app-structure.md       # Express 5 app.js: middleware chain, static, routes
│   ├── auth.md                # JWT patterns: bearer, refresh, role guards, service keys
│   ├── error-handling.md      # AppError hierarchy, centralized errorHandler, Prisma mapping
│   ├── validation.md          # Zod validate() middleware pattern (req.validated)
│   ├── config.md              # Env parsing: required() helper, constants.js
│   ├── logging.md             # Pino setup, LOG_LEVEL, request context
│   ├── background-jobs.md     # BullMQ (Scarlett/Jom) vs node-cron (Centurion/SirDashboard)
│   └── websocket.md           # WebSocket setup (Scarlett claw runtime pattern)
├── 03-nuxt/
│   ├── README.md              # Scaffold overview (nuxt.config, app/ dir layout)
│   ├── nuxt-config.md         # Modules: tailwindcss, color-mode, shadcn-nuxt, google-fonts, svgo
│   ├── auth-flow.md           # useApi() composable + interceptor 401→refresh→retry
│   ├── state-management.md    # useState + localStorage (simple) vs Pinia (multi-store)
│   ├── layouts-pages.md       # auth.vue + default.vue, page structure conventions
│   ├── composables-pattern.md # useApi, useAuth patterns, auto-import conventions
│   └── shadcn-vue.md          # Ui prefix convention, component dir structure
├── 04-prisma/
│   ├── README.md              # Prisma + MySQL setup (adapter-mariadb driver)
│   ├── schema-patterns.md     # Common model patterns, enums, relations
│   ├── migrations.md          # Migration workflow: migrate deploy vs migrate dev
│   ├── seed.md                # prisma/seed.js pattern
│   └── prisma-client.md       # Singleton PrismaClient, soft disconnect on shutdown
├── 05-shared-packages/
│   ├── README.md              # When to extract shared, naming convention @project/*
│   ├── shared-utils.md        # @project/shared: constants, validators (Zod), utils
│   └── chimpclaw-bridge.md    # Tool catalog loader (Scarlett) + host-agent client (Jom)
├── 06-testing/
│   ├── README.md              # Vitest + supertest setup overview
│   ├── vitest-config.md       # vitest.config.js patterns, coverage v8, timeout
│   ├── supertest-patterns.md  # HTTP integration test patterns, app injection
│   └── safety.md              # TEST_DATABASE_URL !== DATABASE_URL guards
└── 07-deployment/
    ├── README.md              # PM2 ecosystem overview
    ├── ecosystem.config.md    # PM2 config pattern, port conventions (4xxx API, 4xx1 web)
    ├── env-config.md          # dotenvx for API, --dotenv for Nuxt, .env.example template
    └── production.md          # systemd services, logging, graceful shutdown
```

### Index file (`index.yaml`)

```yaml
version: 1
domain: nuxt-express-stack
description: Patrones estandarizados para proyectos Nuxt+Express con Prisma + MySQL
sections:
  - id: "01"
    title: Monorepo
    leaves:
      - id: "01-01"
        label: Turbo vs Concurrently
        file: 01-monorepo/README.md
      - id: "01-02"
        label: Configuración Turbo
        file: 01-monorepo/turbo-setup.md
      - id: "01-03"
        label: Yarn Berry
        file: 01-monorepo/package-manager.md
  - id: "02"
    title: Express API
    leaves:
      - id: "02-01"
        label: Scaffold de API Express 5
        file: 02-express-api/README.md
      - id: "02-02"
        label: JWT Auth
        file: 02-express-api/auth.md
      - id: "02-03"
        label: Error handling
        file: 02-express-api/error-handling.md
      - id: "02-04"
        label: Validación con Zod
        file: 02-express-api/validation.md
  - id: "03"
    title: Nuxt Dashboard
    file: 03-nuxt/README.md
  - id: "04"
    title: Prisma + MySQL
    file: 04-prisma/README.md
  - id: "05"
    title: Shared Packages
    file: 05-shared-packages/README.md
  - id: "06"
    title: Testing
    file: 06-testing/README.md
  - id: "07"
    title: Deployment
    file: 07-deployment/README.md
```

## Design decisions

1. **One corpus, both skill and RAG**: Each markdown file is a standalone chunk that agents read directly AND knowledge-bridge indexes independently. The `index.yaml` provides the taxonomy for KB.
2. **Extract common denominator**: Each topic documents the pattern shared across ≥2 projects. Divergences are noted as "variants" (e.g., Pinia vs useState) with a recommendation.
3. **Turbo by default, Concurrently as variant**: New projects with 3+ workspaces use Turbo. Simple 2-app repos use Concurrently.
4. **Express 5 + Zod + Pino**: The stack chosen by 3 of 4 projects. Centurion/SirDashboard's per-route try/catch is NOT the recommended pattern — centralized AppError hierarchy wins.
5. **SPA with shadcn-vue**: All 4 use Nuxt SPA. shadcn-vue with `Ui` prefix is consistent across 3 of 4.
6. **Yarn 4 berry**: 3 of 4 already migrated. SirDashboard on Yarn Classic is legacy — new projects use Yarn 4.
7. **Prisma + MariaDB adapter**: All use MySQL-family databases. Scarlett/Jom use `@prisma/adapter-mariadb`.

## Out of scope

- The knowledge-bridge service itself (already exists at `jom/packages/knowledge-bridge/`)
- Project-specific business logic (funnels, leads, CRM entities, etc.)
- Code generation / scaffolding scripts
- CI/CD pipelines (GitHub Actions)
- Deployment to specific cloud providers

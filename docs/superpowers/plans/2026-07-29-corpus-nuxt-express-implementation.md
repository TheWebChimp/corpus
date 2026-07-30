# Corpus Nuxt+Express Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a standardized corpus of Nuxt+Express patterns extracted from 4 existing projects (Scarlett, Jom, Centurion, SirDashboard) so agents can reuse them instead of re-solving common problems.

**Architecture:** Flat directory structure under `D:\Work\chimpdeas\corpus\` with numbered domain folders. Each folder has a `README.md` overview plus focused files per sub-topic. An `index.yaml` provides the taxonomy for knowledge-bridge ingestion.

**Tech Stack:** Markdown, YAML

## Global Constraints

- All files go under `D:\Work\chimpdeas\corpus\`
- Every topic must document the pattern shared across >= 2 projects
- Divergences noted as "variants" with recommendation
- Source projects: Scarlett, Jom, Centurion, SirDashboard (see paths in spec)
- No business-logic-specific content (funnels, leads, CRM entities, etc.)

---

### Task 1: index.yaml + 01-monorepo section

**Files:**
- Create: `index.yaml`
- Create: `01-monorepo/README.md`
- Create: `01-monorepo/turbo-setup.md`
- Create: `01-monorepo/concurrently-setup.md`
- Create: `01-monorepo/package-manager.md`
- Create: `01-monorepo/scripts-convention.md`

**Interfaces:**
- Produces: Root taxonomy file and monorepo patterns

- [ ] **Create `index.yaml`**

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
        label: Concurrently para 2 apps
        file: 01-monorepo/concurrently-setup.md
      - id: "01-04"
        label: Yarn Berry
        file: 01-monorepo/package-manager.md
      - id: "01-05"
        label: Scripts convention
        file: 01-monorepo/scripts-convention.md
  - id: "02"
    title: Express API
    file: 02-express-api/README.md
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

- [ ] **Create `01-monorepo/README.md`** — Overview explaining Turbo vs Concurrently:
  - Turbo: 3+ workspaces, cached builds, dependency graph (Scarlett, Jom)
  - Concurrently: 2 apps only (Centurion, SirDashboard)
  - Recommendation: Turbo for new projects, simple as Concurrently for 2-app
  - Show `turbo.json` patterns from Scarlett (`outputs: [".nuxt/**", ".output/**"]`) and Jom (`outputs: ["dist/**"]`)
  - Show `concurrently -n api,web -c blue,green "yarn api" "yarn web"` from Centurion/SirDashboard

- [ ] **Create `01-monorepo/turbo-setup.md`** — Full turbo.json configs:
  - `$schema: https://turbo.build/schema.json`
  - `dev`: `{ cache: false, persistent: true }`
  - `build`: `{ dependsOn: ["^build"], outputs: [".nuxt/**", ".output/**"] }` (Scarlett Nuxt) vs `outputs: ["dist/**"]` (Jom API)
  - `test`: empty (Scarlett) or `{ dependsOn: ["^build"] }` (Jom)
  - Package manager field: `packageManager: "yarn@4.14.1"`

- [ ] **Create `01-monorepo/concurrently-setup.md`**:
  - `"dev": "concurrently -n api,web -c blue,green \"yarn api\" \"yarn web\""`
  - Requires `concurrently` in devDependencies
  - Each app script runs independently: `"api": "node --watch src/app.js"`

- [ ] **Create `01-monorepo/package-manager.md`**:
  - Yarn 4 berry with `yarnrc.yml` config
  - `.yarn/` directory in repo, `.yarnrc.yml` at root
  - nodeLinker: node-modules (default for Berry compatibility)
  - Yarn 1.x (Classic) as legacy (SirDashboard)
  - Scripts reference: `yarn dev`, `yarn build`, `yarn test`

- [ ] **Create `01-monorepo/scripts-convention.md`** — Standard scripts across projects:
  - `dev`: `turbo dev` or `concurrently`
  - `build`: `turbo build` or `yarn workspace @project/web build`
  - `test`: `vitest run`
  - `test:watch`: `vitest`
  - `test:integration`: separate config with DB guard
  - `db:migrate`, `db:migrate:dev`, `db:push`, `db:seed`, `db:studio`

---

### Task 2: 02-express-api section

**Files:**
- Create: `02-express-api/README.md`
- Create: `02-express-api/app-structure.md`
- Create: `02-express-api/auth.md`
- Create: `02-express-api/error-handling.md`
- Create: `02-express-api/validation.md`
- Create: `02-express-api/config.md`
- Create: `02-express-api/logging.md`
- Create: `02-express-api/background-jobs.md`

- [ ] **Create `02-express-api/README.md`** — Scaffold overview with folder tree (packages/api/src/ layout). Express 5 framework. Standard middleware chain: helmet → cors → json → requestContext → routes → errorHandler.

- [ ] **Create `02-express-api/app-structure.md`** — Middleware chain order from Jom (canonical) and Scarlett (complex variant):
  - `helmet()` (optionally with `crossOriginResourcePolicy: { policy: 'cross-origin' }`)
  - `cors()` or `cors({ origin: true, credentials: true })`
  - `express.json({ limit: '2mb' })`
  - `requestContext` (AsyncLocalStorage)
  - Static routes: `express.static('/uploads', ...)` if needed
  - Main API routes at `/api`
  - Health check at `/health`
  - `errorHandler` last
  - Server in `server.js` (listen + graceful shutdown) or in `app.js` directly

- [ ] **Create `02-express-api/auth.md`** — JWT patterns:
  - **Recommended pattern (Jom)**: `requireAdmin` middleware: Bearer token → `verifyAccessToken()` → DB lookup → `req.admin`. Clean admin-only JWT.
  - **Complex variant (Scarlett)**: Multi-strategy with JWT user + admin JWT + API keys + partners
  - **Simple variant (Centurion/SirDashboard)**: `authenticate` + `authorize(...roles)`, per-route error responses
  - JWT payload structure: `{ sub/adminId, role, kind: 'access' }` (Jom) vs `{ userId, tenantId, role }` (Scarlett) vs `{ id, role }` (Centurion/SirDashboard)
  - Refresh token pattern: `{ sub, kind: 'refresh' }`, separate secret, 7d expiry
  - Recommendation: Jom's pattern — simple, clean, admin-focused

- [ ] **Create `02-express-api/error-handling.md`** — Centralized AppError hierarchy:
  - `AppError(message, statusCode, code)` base class
  - Subclasses: `NotFoundError` (404), `ValidationError` (400), `UnauthorizedError` (401), `ForbiddenError` (403), `ConflictError` (409)
  - Error handler middleware: catches AppError → `{ error: { code, message, details? } }`
  - Prisma error mapping: P2002 → 409 CONFLICT, P2025 → 404 NOT_FOUND
  - Also handle Multer `LIMIT_FILE_SIZE` (Jom pattern)
  - **Not recommended**: per-route try/catch (Centurion/SirDashboard) — inconsistent
  - Include full code for AppError classes and errorHandler middleware

- [ ] **Create `02-express-api/validation.md`** — Zod validation middleware:
  - `validate(schema)` middleware: `schema.safeParse(req.body)` → `req.validated = result.data`
  - Returns `400` with field errors on failure
  - Centurion/SirDashboard pattern (canonical): sets `req.validated`
  - Scarlett variant: `validateBody(schema)`, `validateQuery(schema)`
  - Include full middleware code

- [ ] **Create `02-express-api/config.md`** — Env parsing:
  - `required()` helper (Jom) that throws in production with clear message
  - Test-mode defaults: `isTest ? 'test_value' : required('VAR')`
  - Scarlett: config module with sections (database, jwt, adminJwt, encryption, redis)
  - **Not recommended**: raw `process.env` reads (Centurion/SirDashboard)
  - Use `@dotenvx/dotenvx` as env loader

- [ ] **Create `02-express-api/logging.md`** — Pino setup:
  ```js
  import pino from 'pino';
  const logger = pino({
    level: config.nodeEnv === 'test' ? 'silent' : (process.env.LOG_LEVEL || 'info'),
    transport: config.nodeEnv === 'development'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
  });
  ```
  - Not recommended: custom JSON logger (Centurion) or console.log (SirDashboard)
  - AsyncLocalStorage `requestContext` with x-request-id header (Jom) or userId+tenantId (Scarlett)

- [ ] **Create `02-express-api/background-jobs.md`**:
  - BullMQ for complex jobs (Scarlett has 10+ workers, Jom has simple queues)
  - node-cron for simple scheduled tasks (Centurion nightly sync, SirDashboard dash sync 3x daily)
  - Recommendation: BullMQ for heavy processing, node-cron for simple periodic tasks

---

### Task 3: 03-nuxt section

**Files:**
- Create: `03-nuxt/README.md`
- Create: `03-nuxt/nuxt-config.md`
- Create: `03-nuxt/auth-flow.md`
- Create: `03-nuxt/state-management.md`
- Create: `03-nuxt/layouts-pages.md`
- Create: `03-nuxt/composables-pattern.md`
- Create: `03-nuxt/shadcn-vue.md`

- [ ] **Create `03-nuxt/README.md`** — Scaffold overview:
  - Nuxt 3 SPA (`ssr: false`)
  - `app/` source directory (Scarlett, Jom) or root components (Centurion, SirDashboard)
  - Standard modules: `@nuxtjs/tailwindcss`, `@nuxtjs/color-mode`, `shadcn-nuxt`, `nuxt-svgo`
  - `runtimeConfig.public.apiBase` for API URL

- [ ] **Create `03-nuxt/nuxt-config.md`** — Nuxt config patterns with module list and key settings

- [ ] **Create `03-nuxt/auth-flow.md`** — Auth flow patterns:
  - **Plugin approach (recommended, Jom)**: `$fetch.create()` with `onRequest`/`onResponseError` interceptors
  - **Composable approach (Centurion/SirDashboard)**: `useApi()` composable that wraps `$fetch` with 401 handling
  - **Scarlett variant**: `useApi()` composable + dedicated `useTokenManager`
  - Auto-refresh on 401 → retry → logout + redirect on failure
  - Show full `useApi.js` implementation (Centurion pattern is simplest)

- [ ] **Create `03-nuxt/state-management.md`**:
  - **Recommended (Centurion/SirDashboard)**: `useState()` + localStorage for simple apps
  - **Complex (Scarlett/Jom)**: Pinia for multi-store apps
  - Show both patterns with examples

- [ ] **Create `03-nuxt/layouts-pages.md`** — Layout pattern: `auth.vue` (login/register) + `default.vue` (app shell). Page guard middleware.

- [ ] **Create `03-nuxt/composables-pattern.md`** — Standard composables:
  - `useApi()`: returns `{ apiFetch }` or `{ get, post, put, patch, del }`
  - `useAuth()`: wraps store/useState, returns `{ user, login, logout, hasRole }`
  - Auto-import from `composables/` dir

- [ ] **Create `03-nuxt/shadcn-vue.md`** — shadcn-vue configuration:
  - `prefix: 'Ui'` (Scarlett/Jom/Centurion) vs `prefix: ''` (SirDashboard — not recommended)
  - `componentDir: './app/components/ui'` (Scarlett/Jom) vs `'./components/ui'` (Centurion/SirDashboard)
  - vue-sonner `ui-sonner` usage in `app.vue`

---

### Task 4: 04-prisma + 05-shared-packages sections

**Files:**
- Create: `04-prisma/README.md`
- Create: `04-prisma/schema-patterns.md`
- Create: `04-prisma/migrations.md`
- Create: `04-prisma/seed.md`
- Create: `04-prisma/prisma-client.md`
- Create: `05-shared-packages/README.md`
- Create: `05-shared-packages/shared-utils.md`
- Create: `05-shared-packages/chimpclaw-bridge.md`

- [ ] **Create `04-prisma/README.md`**:
  - Prisma + MySQL, `@prisma/adapter-mariadb` driver (Scarlett/Jom) or standard (Centurion/SirDashboard)
  - Generator: `prisma-client-js`
  - Datasource: `provider = "mysql"` with `DATABASE_URL` env var
  - Root-level `prisma/` directory for shared schema

- [ ] **Create `04-prisma/schema-patterns.md`** — Schema conventions:
  - `id` field: `String @id @default(cuid())` (Scarlett/Jom) or `Int @id @default(autoincrement())` (Centurion/SirDashboard)
  - Timestamps: `createdAt`/`updatedAt` with `@default(now())`/`@updatedAt`
  - Soft delete: `deletedAt DateTime?` on key models (Scarlett pattern)
  - Enums defined at schema top
  - Relations: explicit `@relation` with `onDelete: Cascade`

- [ ] **Create `04-prisma/migrations.md`**:
  - `prisma migrate dev` for development
  - `prisma migrate deploy` for production (CI/CD)
  - `prisma db push` for quick prototyping
  - Migration files in `prisma/migrations/`

- [ ] **Create `04-prisma/seed.md`**:
  - `prisma/seed.js` at root, referenced in `package.json` `"prisma": { "seed": "node prisma/seed.js" }`
  - Uses `PrismaClient` directly with `$transaction` for bulk inserts

- [ ] **Create `04-prisma/prisma-client.md`** — Singleton pattern:
  ```js
  import { PrismaClient } from '@prisma/client';
  const prisma = new PrismaClient();
  export default prisma;
  ```
  - Simple singleton (Centurion/SirDashboard) vs extended (Scarlett with soft-delete + MariaDB adapter)
  - Soft disconnect on server shutdown: `prisma.$disconnect()` in `SIGTERM`/`SIGINT`
  - Recommendation: start simple, add extensions only when needed

- [ ] **Create `05-shared-packages/README.md`**:
  - Naming: `@project/shared`, `@project/chimpclaw-bridge`
  - When to extract: validators shared between API and Web, constants, role enums
  - Not recommended: extracting before 3+ consumers

- [ ] **Create `05-shared-packages/shared-utils.md`**:
  - Constants: `roles.js`, `deal-status.js`, `transaction-types.js`
  - Validators: Zod schemas for `user.js`, `deal.js`, `office.js`
  - Utils: `commission-calc.js` (SirDashboard pattern with its own tests)
  - Package has own `package.json`, referenced via yarn workspaces

- [ ] **Create `05-shared-packages/chimpclaw-bridge.md`**:
  - **Scarlett variant**: Tool catalog loader — `fetchCatalog()` GETs `/api/v1/claw/tools`, `normalizeSpec()` converts to Anthropic-compatible tools
  - **Jom variant**: Host-agent HTTP client — `createHostAgentClient()` for agent instance lifecycle + messaging (SSE streaming)
  - Both named `chimpclaw-bridge` but serve different purposes

---

### Task 5: 06-testing + 07-deployment sections

**Files:**
- Create: `06-testing/README.md`
- Create: `06-testing/vitest-config.md`
- Create: `06-testing/supertest-patterns.md`
- Create: `06-testing/safety.md`
- Create: `07-deployment/README.md`
- Create: `07-deployment/ecosystem-config.md`
- Create: `07-deployment/env-config.md`

- [ ] **Create `06-testing/README.md`** — Overview: Vitest + Supertest, co-located or per-package test dirs

- [ ] **Create `06-testing/vitest-config.md`**:
  - Vitest v4 with `@vitest/coverage-v8`
  - Config pattern from Jom (cleanest): `globals: false`, `environment: 'node'`, `include: ['packages/**/tests/**/*.test.js']`
  - Centurion variant: co-located tests (`include: ['src/**/*.test.js']`), `fileParallelism: false`
  - Scarlett variant: `globals: true`, 30s timeout, CI single-fork mode

- [ ] **Create `06-testing/supertest-patterns.md`**:
  - Direct import: `import request from 'supertest'` (Jom, Centurion)
  - Build app via `makeApp()` helper or import real `app`
  - Mock auth middleware via `vi.mock()` (Centurion pattern)
  - Real DB with cleanup in `beforeEach` (Jom, Centurion)
  - Show pattern for testing auth (token header) and unauthenticated (expect 401)

- [ ] **Create `06-testing/safety.md`** — Production DB protection:
  - Centurion's exhaustive guard: parse `.env`, compare `TEST_DATABASE_URL` vs `DATABASE_URL`, abort if same
  - Strip sensitive env vars (Google Ads, Meta tokens) so tests use mocks
  - Include full safety guard code

- [ ] **Create `07-deployment/README.md`** — PM2 ecosystem overview, 2-3 apps (api, web, optional cron/runtime)

- [ ] **Create `07-deployment/ecosystem-config.md`**:
  - Standard `ecosystem.config.cjs` with `module.exports = { apps: [...] }`
  - Configuration per app: `name`, `cwd`, `script`, `interpreter`, `env`, `max_memory_restart`, `time: true`
  - API app: fork mode, port convention (4xxx: Scarlett 1337, Centurion 4010, SirDashboard 4000)
  - Web app: Nuxt nitro output `apps/web/.output/server/index.mjs` or `packages/dashboard/.output/server/index.mjs`
  - Cron app: `autorestart: false`, `cron_restart: '0 * * * *'` (Centurion cleanup pattern)
  - External runtime: `interpreter: 'none'`, `min_uptime: '30s'` (SirDashboard chimpclaw agent pattern)
  - dotenvx wrapper: `script: './node_modules/.bin/dotenvx'`, `args: 'run --env-file=.env -- node apps/api/src/server.js'` (Jom pattern)

- [ ] **Create `07-deployment/env-config.md`**:
  - `.env` at repo root
  - API: `@dotenvx/dotenvx` (`import '@dotenvx/dotenvx/config'`) or `dotenv/config`
  - Nuxt: `--dotenv ../../.env` flag in dev script
  - `.env.example` with documented required vars
  - Convention: `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `PORT`, `NODE_ENV`

---

### Task 6: Create remaining corpus directories (empty scaffolding)

**Files:**
- Create directory structure for all 7 sections

- [ ] **Create all directory folders** for each section. Run:
  ```powershell
  mkdir -p 01-monorepo 02-express-api 03-nuxt 04-prisma 05-shared-packages 06-testing 07-deployment
  ```
  (from `D:\Work\chimpdeas\corpus\`)

---

### Task 7: Verify corpus structure

- [ ] **List all files** to verify structure matches spec

```powershell
Get-ChildItem -Recurse -File | Select-Object FullName
```

Expected: 25+ markdown files + index.yaml

- [ ] **Verify content quality**: spot-check 3-4 files for accuracy against source projects

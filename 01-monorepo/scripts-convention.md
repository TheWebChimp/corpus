# Scripts Convention

Scripts estándar extraídos de Scarlett, Jom, Centurion y SirDashboard.

## Dev / Build / Test

| Script | Proyecto | Comando |
|--------|----------|---------|
| `dev` | Scarlett, Jom | `turbo dev` |
| `dev` | Centurion, SirDashboard | `concurrently -n api,web -c blue,green "yarn api" "yarn web"` |
| `build` | Scarlett, Jom | `turbo build` |
| `build` | Centurion, SirDashboard | `yarn workspace @centurion/web build` |
| `test` | Scarlett | `vitest run` |
| `test` | Jom | `vitest run --passWithNoTests` |
| `test:watch` | Scarlett, Jom | `vitest` |
| `test:integration` | Scarlett, Jom | `vitest run --config vitest.integration.config.js` |

## Base de datos (Prisma)

```json
"db:migrate": "prisma migrate deploy",
"db:migrate:dev": "prisma migrate dev",
"db:push": "prisma db push",
"db:seed": "prisma db seed",
"db:studio": "prisma studio"
```

Idénticos en Scarlett y Jom.

En Centurion/SirDashboard los scripts están dentro del workspace de la API:

```json
"db:migrate": "yarn workspace @centurion/api prisma:migrate",
"db:seed": "yarn workspace @centurion/api prisma:seed"
```

## Postinstall

```json
// Centurion — ejecuta prisma:generate después de cada install
"postinstall": "yarn workspace @centurion/api prisma:generate"
```

## Admin

```json
"admin:create": "node scripts/create-admin.js"
```

Presente en Scarlett y Jom.

## Configuración de Prisma seed

```json
"prisma": {
  "seed": "node prisma/seed.js"
}
```

## Convención general

| Categoría | Prefijo | Ejemplos |
|-----------|---------|----------|
| Core | — | `dev`, `build`, `test` |
| Testing | `test:` | `test:watch`, `test:integration` |
| DB | `db:` | `db:migrate`, `db:push`, `db:seed`, `db:studio` |
| Admin | — | `admin:create` |
| Postinstall | — | `postinstall` |

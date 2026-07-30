# Testing

Stack: **Vitest** + **Supertest**.

## Stack

| Herramienta | Uso |
|---|---|
| Vitest | Test runner + aserciones |
| Supertest | HTTP assertions contra Express |
| `@vitest/coverage-v8` | Cobertura (reporter `text` o `lcov`) |

## Directorios

Los tests viven en una de dos convenciones:

- **Per-package**: `packages/**/tests/**/*.test.js` — Jom, Scarlett
- **Co-located**: `src/**/*.test.js` — Centurion (al lado del `.js` que prueban)

## Configuración

```js
// Jom — minimal, sin globals, node env
import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    globals: false,
    environment: 'node',
    include: ['packages/**/tests/**/*.test.js'],
    exclude: ['**/node_modules/**', 'tests/integration/**'],
    coverage: { provider: 'v8', reporter: ['text', 'lcov'] },
  },
});
```

Ver variantes en [`vitest-config.md`](vitest-config.md).

## Seguridad

Los tests **nunca** deben tocar la base de producción. Centurion implementa una guarda exhaustiva que parsea `.env`, compara `TEST_DATABASE_URL` vs `DATABASE_URL`, y aborta si coinciden. Ver [`safety.md`](safety.md).

## Ejecución

```bash
# Proyecto con per-package
yarn test

# Proyecto con co-located
cd apps/api && yarn test

# Solo un archivo
yarn vitest run packages/api/tests/foo.test.js
```

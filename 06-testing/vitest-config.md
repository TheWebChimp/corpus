# Vitest config

## Jom (cleanest)

```js
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: false,
    environment: 'node',
    include: ['packages/**/tests/**/*.test.js'],
    exclude: ['**/node_modules/**', 'tests/integration/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
    },
  },
});
```

## Scarlett

```js
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    testTimeout: 30000,
    ...(process.env.CI ? { pool: 'forks', poolOptions: { forks: { singleFork: true } } } : {}),
    exclude: ['**/node_modules/**', '**/.worktrees/**', '**/dist/**', '**/tests/integration/**', 'packages/chimpclaw-bridge/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text'],
      include: ['packages/api/src/**'],
    },
  },
});
```

Diferencias clave:
- **`globals: true`** — describe/it sin import
- **`testTimeout: 30000`** — 30s por test (provisioningService lento en CI)
- **`singleFork: true` en CI** — evita colisión de workers en runners de 2 cores
- **Excluye** `tests/integration`, `chimpclaw-bridge`
- **Cobertura** solo `packages/api/src/`

## Centurion (per-app + safety guard)

```js
import { defineConfig } from 'vitest/config'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

function parseDotEnv(path) {
  const out = {}
  try {
    const raw = readFileSync(path, 'utf8')
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
      if (!m) continue
      let val = m[2]
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1)
      }
      out[m[1]] = val
    }
  } catch {}
  return out
}

const rootEnv = parseDotEnv(resolve(__dirname, '../../.env'))

// Safety guard omitted here — see safety.md for full version

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
    testTimeout: 15000,
    env: rootEnv,
    fileParallelism: false,
  },
})
```

Diferencias:
- **`include: ['src/**/*.test.js']`** — tests co-located
- **`fileParallelism: false`** — DB compartida, evita pisar datos entre archivos
- **Carga `.env`** manualmente (vitest no respeta `--env-file`)

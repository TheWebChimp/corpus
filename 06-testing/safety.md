# Production DB safety guard

Centurion implementa una guarda exhaustiva en `vitest.config.js` que previene que los tests corran contra la base de producción.

## El problema

Muchos tests hacen `deleteMany({})` en `beforeEach` (borran TODAS las filas). Históricamente esto cargaba el `DATABASE_URL` del `.env` raíz — el mismo de prod — y una corrida de la suite vació tablas reales (incidente 2026-07-13).

## La solución

Se exige un `TEST_DATABASE_URL` dedicado y se aborta si coincide con prod:

```js
import { defineConfig } from 'vitest/config'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// Cargar el .env de la raíz del monorepo para que los tests que tocan
// Prisma encuentren DATABASE_URL (los scripts dev/start ya lo hacen via
// --env-file=../../.env, pero vitest no).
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

// ─── SEGURIDAD: los tests JAMÁS deben correr contra producción ──────────
function dbIdentity(url) {
  if (!url) return null
  const m = url.match(/@([^/]+)\/([^?]+)/)
  return m ? `${m[1]}/${m[2]}` : url
}

const prodUrl = process.env.DATABASE_URL || rootEnv.DATABASE_URL
const testDbUrl = process.env.TEST_DATABASE_URL || rootEnv.TEST_DATABASE_URL

if (!testDbUrl) {
  throw new Error(
    '\n\n🛑 Tests abortados: falta TEST_DATABASE_URL.\n' +
    'La suite borra filas (deleteMany({})) — NUNCA debe correr contra prod.\n' +
    'Definí una base de datos DEDICADA para tests, ej:\n' +
    '  TEST_DATABASE_URL="mysql://user:pass@localhost:3306/centurion_test" yarn test\n\n',
  )
}

if (dbIdentity(testDbUrl) === dbIdentity(prodUrl)) {
  throw new Error(
    '\n\n🛑 Tests abortados: TEST_DATABASE_URL apunta a la MISMA base que DATABASE_URL (prod).\n' +
    `  prod: ${dbIdentity(prodUrl)}\n  test: ${dbIdentity(testDbUrl)}\n` +
    'Usá una base separada — los tests borran filas.\n\n',
  )
}

// Los tests usan SIEMPRE la base de test; nunca la de prod.
rootEnv.DATABASE_URL = testDbUrl

// Google Ads y Meta Ads envs son filtradas para que cada servicio siempre
// caiga en mock en tests, independientemente de si el .env del dev las tiene
// pobladas. Tests que ejercitan el path real mockean el SDK/fetch y setean
// envs ellos mismos via beforeEach.
for (const k of Object.keys(rootEnv)) {
  if (k.startsWith('GOOGLE_ADS_')) delete rootEnv[k]
  if (k === 'META_ACCESS_TOKEN' || k === 'META_GRAPH_VERSION') delete rootEnv[k]
}

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
    testTimeout: 15000,
    env: rootEnv,
    // Single DB shared across files — disable file-level parallelism so
    // per-file beforeEach cleanup doesn't trample data from concurrent files.
    fileParallelism: false,
  },
})
```

## Mecanismos de seguridad

| Mecanismo | Descripción |
|---|---|
| `TEST_DATABASE_URL` requerida | Aborta si no está definida |
| Identity check | Compara host+db entre test y prod URL |
| Sobrescribe `DATABASE_URL` | Los tests siempre usan `TEST_DATABASE_URL` |
| Filtra envs sensibles | Elimina `GOOGLE_ADS_*`, `META_ACCESS_TOKEN`, `META_GRAPH_VERSION` |
| `fileParallelism: false` | Evita que archivos concurrentes se pisen datos entre sí |

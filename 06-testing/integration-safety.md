# Integration Test DB Safety Guard

Los tests de integración usan una instancia real de Prisma contra una base de datos desechable. El riesgo de apuntar accidentalmente a producción requiere una guarda explícita.

## Regex guard

El archivo de test evalúa `DATABASE_URL` al momento de importarlo y aborta si no coincide con el patrón esperado:

```js
const url = process.env.DATABASE_URL || '';
if (!/scarlett_test|_test(\b|\?|$)/.test(url)) {
  throw new Error(
    `[integration] REFUSING TO RUN: DATABASE_URL no apunta a una BD de test (*_test). ` +
    `URL actual: ${url}`,
  );
}
```

El regex exige que el nombre de la base contenga `_test`. Esto cubre variantes como `foo_test`, `foo_test?charset=utf8`, y `foo_test?connection_limit=5`. Es una guarda mínima — complementa, no reemplaza, la guarda a nivel de `vitest.config` (ver `safety.md`).

## resetDb() con FOREIGN_KEY_CHECKS

El helper de reset elimina físicamente todas las filas (DELETE real, no soft delete). Como el orden de borrado importa con foreign keys, se desactiva temporalmente la verificación:

```js
export async function resetDb() {
  await prisma.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=0');
  await prisma.$executeRawUnsafe('DELETE FROM agents');
  await prisma.$executeRawUnsafe('DELETE FROM claws');
  await prisma.$executeRawUnsafe('DELETE FROM users');
  await prisma.$executeRawUnsafe('DELETE FROM identities');
  await prisma.$executeRawUnsafe('DELETE FROM tenants');
  await prisma.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=1');
}
```

Las tablas se listan en orden de dependencia inversa (hijos antes que padres) aunque `FOREIGN_KEY_CHECKS=0` lo permitiría en cualquier orden — mantener el orden explícito documenta la jerarquía y es ligeramente más seguro si el guard falla.

## Factory functions

Cada entidad tiene una función factory que crea una fila con defaults sensatos:

```js
export async function seedTenant({ slug, name, backend } = {}) {
  const id = createId();
  return prisma.tenant.create({
    data: {
      id,
      name: name || slug || id,
      slug: slug || id,
      ...(backend ? { backend } : {}),
    },
  });
}

export async function seedClaw({
  type = 'CHIMPCLAW',
  agentApiUrl = 'http://127.0.0.1:1/api',
  apiKey = 'sk_test',
  name,
} = {}) {
  const id = createId();
  return prisma.claw.create({
    data: { id, name: name || `claw-${id}`, type, agentApiUrl, apiKey },
  });
}
```

Los defaults están diseñados para que el test más simple llame `seedTenant()` sin argumentos y obtenga un tenant válido. Los parámetros opcionales permiten sobreescribir solo lo que el test necesita.

## Setup/teardown flow

```js
import { prisma, resetDb, seedTenant } from './_db.js';

beforeEach(async () => {
  await resetDb();
});

test('creates a user under a tenant', async () => {
  const tenant = await seedTenant({ slug: 'acme' });
  // ...
});
```

El `resetDb()` en `beforeEach` (no `beforeAll`) garantiza que cada test arranque limpio, independientemente de lo que haya dejado el test anterior.

## Seguridad en capas

| Capa | Mecanismo |
|---|---|
| CI/CD | `DATABASE_URL` de test inyectada por el pipeline |
| Config | Guarda en `vitest.config` que exige `TEST_DATABASE_URL` separada |
| Runtime | Regex guard en `_db.js` que aborta si la URL no contiene `_test` |
| Reset | `FOREIGN_KEY_CHECKS=0` evita errores de orden de borrado |
| Factory defaults | Valores con prefijo `test`/`sk_` para identificar datos de test |

Ninguna capa es suficiente por sí sola — la combinación hace virtualmente imposible que una corrida de tests dañe producción.

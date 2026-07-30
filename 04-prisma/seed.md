# Seed

## Ubicación

`prisma/seed.js` en la raíz del repo, referenciado desde `package.json`:

```json
{
  "prisma": {
    "seed": "node prisma/seed.js"
  }
}
```

## Estructura típica

```js
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const admin = await prisma.admin.create({
    data: {
      email: 'admin@correo.com',
      name: 'Admin',
      passwordHash: '$2b$10$...',
      role: 'ADMIN',
    },
  })

  // Inserciones en lote con transacción
  const [role1, role2] = await prisma.$transaction([
    prisma.role.create({ data: { name: 'ADMIN' } }),
    prisma.role.create({ data: { name: 'USER' } }),
  ])
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
```

## Patrones

- Usa `PrismaClient` directamente, sin singletons ni adaptadores.
- `$transaction()` para inserts en lote que deben ser atómicos.
- Desconexión explícita en `finally` para evitar colgar el proceso.
- Seed idempotente: verificar si ya existe el registro antes de crearlo (`findUnique` + `upsert`).
- Sin lógica de negocio — solo datos de referencia y desarrollo.

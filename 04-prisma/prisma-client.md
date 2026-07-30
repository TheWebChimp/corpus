# PrismaClient singleton

## Variante simple — Centurion / SirDashboard

```js
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export default prisma
```

Sin adaptador, sin pooling, sin soft delete. Un archivo de 5 líneas.

## Variante con soft delete + MariaDB — Scarlett / Jom

```js
import pkg from '@prisma/client'
const { PrismaClient } = pkg
import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import config from '../config/index.js'

const SOFT_DELETE_MODELS = ['tenant', 'user', 'apiKey']

const dbUrl = config.database.url.replace(/^mysql:\/\//, 'mariadb://')
const separator = dbUrl.includes('?') ? '&' : '?'
const adapterUrl = dbUrl.includes('connection_limit')
  ? dbUrl
  : `${dbUrl}${separator}connection_limit=5`
const adapter = new PrismaMariaDb(adapterUrl)
const basePrisma = new PrismaClient({ adapter })

const prisma = basePrisma.$extends({
  query: {
    $allModels: {
      async findMany({ model, args, query }) {
        if (SOFT_DELETE_MODELS.includes(camelCase(model))) {
          if (!args.where) args.where = {}
          if (args.where.deletedAt === undefined) args.where.deletedAt = null
        }
        return query(args)
      },
      // findFirst, findUnique, count — mismo patrón
      async delete({ model, args, query }) {
        if (SOFT_DELETE_MODELS.includes(camelCase(model))) {
          return basePrisma[camelCase(model)].update({
            where: args.where,
            data: { deletedAt: new Date() },
          })
        }
        return query(args)
      },
    },
  },
})

export default prisma
```

La extensión convierte `delete` en `update` y filtra `deletedAt = null` automáticamente para los modelos definidos en `SOFT_DELETE_MODELS`.

## Graceful shutdown

```js
process.on('SIGTERM', async () => {
  await prisma.$disconnect()
  process.exit(0)
})
process.on('SIGINT', async () => {
  await prisma.$disconnect()
  process.exit(0)
})
```

## Recomendación

Empezar con la variante simple. Agregar soft delete y MariaDB solo cuando el proyecto requiera conexiones pooling o borrado lógico. La extensión con `$extends` añde complejidad que no se justifica hasta que hay al menos 3 modelos con soft delete.

# Migraciones

## Flujo de desarrollo

```bash
# Crear/actualizar migración después de cambiar schema.prisma
yarn db:migrate:dev
# → prisma migrate dev
# → crea archivo SQL en prisma/migrations/
# → aplica la migración a la DB local
# → regenera Prisma Client
```

Si el schema cambió pero no se requiere una migración nueva (solo añadir un modelo nuevo), `prisma migrate dev --create-only` genera el archivo sin aplicarlo.

## Producción / CI/CD

```bash
yarn db:migrate
# → prisma migrate deploy
# → aplica migrations pendientes sin confirmación
# → seguro para entornos automatizados
```

`migrate deploy` falla si hay migrations sin aplicar o si el historial local difiere del de la base de datos.

## Prototipado rápido

```bash
yarn db:push
# → prisma db push
# → sincroniza el schema directamente sin crear archivos de migración
# → útil en etapas tempranas o para ajustes exploratorios
```

`db push` no deja rastro — no conviene en equipos múltiples ni en producción.

## Seed

```bash
yarn db:seed
# → prisma db seed
# → ejecuta node prisma/seed.js
```

Se ejecuta automáticamente después de `prisma migrate dev` y `prisma db push` cuando existe la configuración `"prisma": { "seed": "node prisma/seed.js" }` en `package.json`.

## Studio

```bash
yarn db:studio
# → prisma studio
# → abre http://localhost:5555 con un explorador GUI de la base de datos
```

## Resumen visual

```
Schema change → yarn db:migrate:dev → migration file → commit
CI/CD         → yarn db:migrate       → deploy (idempotente)
Prototype     → yarn db:push          → sin archivos
Explore       → yarn db:studio        → GUI local
```

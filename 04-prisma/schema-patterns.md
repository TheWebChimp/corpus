# Patrones de schema

## ID fields

Dos estrategias según el proyecto:

```prisma
// Scarlett / Jom — CUID strings
id String @id @default(cuid())

// Centurion / SirDashboard — autoincrement enteros
id Int @id @default(autoincrement())
```

Se elige `cuid()` cuando el ID se expone en URLs o se necesita generar sin depender de la base de datos. Los enteros autoincrementales son más eficientes en índices y joins.

## Timestamps

Todos los modelos incluyen:

```prisma
createdAt DateTime @default(now())
updatedAt DateTime @updatedAt
```

`@updatedAt` actualiza automáticamente el campo en cada `update`/`upsert`.

## Soft delete — Scarlett / Jom

Los modelos que pueden eliminarse lógicamente agregan:

```prisma
deletedAt DateTime?
```

El filtrado automático se implementa via `$extends` en el cliente (ver `prisma-client.md`). La extensión intercepta `findMany`, `findFirst`, `findUnique`, `count`, `delete` y `deleteMany` para añadir `where.deletedAt = null` o convertir el delete en update. Solo aplica a modelos listados explícitamente (`SOFT_DELETE_MODELS`).

Los proyectos Centurion / SirDashboard no usan soft delete — eliminan físicamente.

## Naming y table mapping

Los modelos se nombran en singular con PascalCase y se mapean a tablas en snake_case plural:

```prisma
model ClawRuntimeEvent {
  ...
  @@map("claw_runtime_events")
}
```

## Enums

Se definen en el tope del schema, antes que cualquier modelo:

```prisma
enum AgentStatus {
  PROVISIONING
  ACTIVE
  FAILED
  DELETING
  DRAFT
}
```

Se referencian directamente en los campos del modelo:

```prisma
status AgentStatus @default(PROVISIONING)
```

## Relaciones

```prisma
// 1-N con cascade
model Agent {
  channels AgentChannel[]
}
model AgentChannel {
  agent Agent @relation(fields: [agentId], references: [id], onDelete: Cascade)
}

// 1-N opcional
model Claw {
  tenants Tenant[]
}
model Tenant {
  claw   Claw?  @relation(fields: [clawId], references: [id])
  clawId String?
}
```

`onDelete: Cascade` se usa en relaciones donde el hijo no tiene sentido sin el padre (ej. `ClawRuntimeEvent` sin `Claw`). En relaciones opcionales se omite.

## Indexes

```prisma
@@index([clawId, createdAt])
@@unique([agentId, channelType, externalId])
```

Se indexan las columnas más frecuentes en queries: foreign keys, combinaciones de filtro, campos de ordenamiento.

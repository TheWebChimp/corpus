# Soft Delete con Unique Field Mangling

## El problema

Cuando un modelo soft-deleteable tiene columnas con `@unique`, no se puede crear un nuevo registro cuyo valor único ya exista — aunque el original esté "borrado". Ejemplo:

```prisma
model User {
  id        String    @id @default(cuid())
  email     String    @unique
  deletedAt DateTime?
}
```

Tras soft-deletear `alice@example.com`, un segundo registro con el mismo email choca contra el unique. La solución: **mangle** (mutilar) el valor único durante el delete.

## Estrategia de mangling

Se agrega un sufijo `--deleted-<timestamp>-<cuid>` al valor original. El timestamp es `Date.now()` y el CUID se trunca a 8 caracteres, suficiente para evitar colisiones incluso dentro del mismo milisegundo.

```js
import { createId } from '@paralleldrive/cuid2';

export function buildSoftDeleteUpdate(currentValues, uniqueFields, extra = {}) {
  const suffix = `--deleted-${ Date.now() }-${ createId().slice(0, 8) }`;
  const update = { deletedAt: new Date(), ...extra };
  for (const field of uniqueFields) {
    const value = currentValues?.[field];
    if (value === null || value === undefined) continue;
    const baseValue = typeof value === 'string' && value.includes('--deleted-')
      ? value.slice(0, value.indexOf('--deleted-'))
      : value;
    update[field] = `${ baseValue }${ suffix }`;
  }
  return update;
}
```

Propiedades clave:

- **Un solo sufijo por llamada**: todas las columnas únicas de un mismo registro reciben el mismo sufijo, lo que facilita correlacionar filas mangledas en el mismo evento.
- **Saltar nulos/undefined**: columnas únicas que son nullable y están vacías no se tocan.
- **Re-delete seguro**: si el valor ya contiene `--deleted-`, se trunca antes del marcador y se re-appendea el nuevo sufijo. Esto evita cadenas como `foo--deleted-A--deleted-B--deleted-C`.

## Integración con Prisma

Se invoca desde la extensión de soft delete (`$extends`) antes del update:

```js
async delete({ model, args, query }) {
  if (SOFT_DELETE_MODELS.includes(camelCase(model))) {
    const current = await basePrisma[camelCase(model)].findUnique({
      where: args.where,
    });
    const update = buildSoftDeleteUpdate(
      current,
      UNIQUE_FIELDS_BY_MODEL[model] || [],
    );
    return basePrisma[camelCase(model)].update({
      where: args.where,
      data: update,
    });
  }
  return query(args);
}
```

Requiere un mapa `UNIQUE_FIELDS_BY_MODEL` que liste las columnas `@unique` por modelo:

```js
const UNIQUE_FIELDS_BY_MODEL = {
  user: ['email'],
  apiKey: ['key'],
  tenant: ['slug'],
};
```

## Query filters

Las queries deben excluir registros mangledos. Con `$extends` el filtro `deletedAt = null` se aplica automáticamente en `findMany`/`findFirst`/`findUnique`. Si se necesita incluir mangledos explícitamente (ej. para un historial de auditoría), se pasa `deletedAt: { not: null }` en el where.

## Cuándo usarlo

- Modelos con `@unique` que se soft-deletean y se necesita recrear el mismo valor único después.
- No es necesario si los valores únicos son UUIDs/CUIDs (nadie va a crear otro igual).
- Tampoco si el modelo no se re-crea con el mismo valor natural (ej. una ApiKey no se regenera con la misma key).

## Alternativas

- **Unique compuesto** con `deletedAt`: `@@unique([email, deletedAt])` — más limpio pero cambia el schema y requiere manejar el caso donde `deletedAt` es null (MySQL permite múltiples nulls en unique compuestos).
- **Columna `originalEmail`**: duplica el valor sin mangle para referencia — útil si necesitas mostrar "este usuario se llamaba alice@example.com" post-delete, pero agrega complejidad al schema.

El mangling directo es más simple y no modifica el schema, pero destruye el valor original. Si conservarlo es necesario, combinar mangling con una columna de backup.

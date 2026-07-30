# Estado Derivado desde Timestamps

## El patrón

En lugar de una columna `status` que se mantiene manualmente, el estado se deriva de timestamps. Cada transición de estado es un campo `DateTime?` que registra cuándo ocurrió. La ausencia/presencia del timestamp combinada con comparaciones de fecha determina el estado actual.

```prisma
model RedFlag {
  id              String    @id @default(cuid())
  flagDate        DateTime
  confirmedAt     DateTime?
  objectedAt      DateTime?
  completedAt     DateTime?
  droppedAt       DateTime?
}
```

No hay `status PROPOSED | ACTIVE | EXPIRED | ...` — el estado se calcula:

```js
function deriveState(flag, today) {
  if (flag.droppedAt)        return 'DROPPED';
  if (flag.objectedAt)       return 'OBJECTED';
  if (flag.completedAt)      return 'COMPLETED';
  if (today && flag.flagDate < today)  return 'EXPIRED';
  if (today && flag.flagDate > today)  return 'SCHEDULED';
  if (!flag.confirmedAt)     return 'PROPOSED';
  if (flag.task?.status === 'BLOCKED') return 'BLOCKED';
  return 'ACTIVE';
}
```

## El decorator wrapper

Derivar estado en cada lectura se centraliza en un wrapper `decorate()`:

```js
function decorate(flag, today) {
  return { ...flag, state: deriveState(flag, today) };
}
```

Cada servicio que devuelve flags aplica `.map(f => decorate(f, today))` antes de retornar. La fecha `today` se pasa como parámetro en lugar de calcularse dentro de `deriveState` para mantener la función pura y testeable.

## Ventajas

- **Auto-respuesta al tiempo**: EXPIRED aparece solo cuando `today > flagDate`, sin necesidad de un cron que barra la tabla a medianoche. El estado es correcto aunque nadie haya corrido un job.
- **Fuente única de verdad**: los timestamps son el registro de eventos reales. Un `status` duplicaría información que puede desincronizarse.
- **Historial natural**: cada timestamp conserva cuándo pasó algo, sin necesidad de tablas de auditoría separadas para cambios de estado.

## Tradeoffs

| Aspecto | Status columna | Estado derivado |
|---|---|---|
| Lectura | Directa, sin cálculo | Requiere `decorate()` |
| Query por estado | `WHERE status = 'ACTIVE'` | `WHERE completedAt IS NULL AND ...` |
| Consistencia | Puede desincronizarse | Siempre consistente |
| Nuevos estados | Migración + backfill | Solo nueva función |
| Índices | Un único índice | Múltiples índices parciales |

## Cuándo usarlo

- El estado depende del tiempo (EXPIRED, SCHEDULED, OVERDUE) — estados que cambian sin intervención humana.
- Los estados son mutuamente excluyentes y ordenables.
- Se necesita el registro histórico de cuándo ocurrió cada transición.

## Cuándo NO usarlo

- El estado es puramente de negocio y no tiene relación con el tiempo (ej. `ORDER_STATUS: PENDING | SHIPPED | DELIVERED`).
- Se necesitan queries frecuentes por estado sobre millones de filas, donde los índices parciales no son suficientes y un único índice clusterizado en `status` sería más eficiente.
- Se requiere que el estado persista aunque los timestamps cambien (ej. un reporte congelado en el tiempo).

## Queries con estado derivado

```js
// Reemplaza: WHERE status = 'ACTIVE'
where: {
  confirmedAt: { not: null },
  completedAt: null,
  droppedAt: null,
  objectedAt: null,
  flagDate: today,
}

// Reemplaza: WHERE status = 'EXPIRED'
where: {
  completedAt: null,
  droppedAt: null,
  objectedAt: null,
  flagDate: { lt: today },
}
```

La expresión de estado en queries es más verbosa, pero se encapsula en constantes como `activeSlotWhere` que se reusan a través del servicio.

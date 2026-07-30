# Side Effect Discipline

## Principio

Las operaciones primarias (escribir DB, validar input) se `await`. Los side effects no críticos (notificar, cachear, loguear, sync) se disparan con fire-and-forget. Cada uno documenta por qué es seguro perderlo.

## Fire-and-forget con .catch(() => {})

```js
// taskCommentService.js
notifyMention({ ... }).catch(() => {});
notifyComment({ ... }).catch(() => {});

// taskService.js: la asignación ya se guardó en DB, la noti es best-effort
notifyAssigned({ ... }).catch(() => {});

// attachmentService.js: el archivo ya se eliminó de DB, el S3 delete es best-effort
await deleteFile(attachment.fileUrl).catch(() => {});
```

## setImmediate() para audit logging

El activity log escribe en una DB separada (MariaDB) para no afectar la principal. Corre diferido con `setImmediate`:

```js
// middleware/activityLog.js
function logActivity(payload) {
  setImmediate(async () => {
    try {
      const ctx = getRequestContext();
      const activityPrisma = getActivityPrisma();
      await activityPrisma.activityLog.create({ data: { userId: ctx.userId, ... } });
    } catch (err) {
      logger.error({ err }, 'Activity log write failed');
    }
  });
}
```

El `setImmediate` garantiza que la respuesta HTTP se envía antes de tocar la audit DB.

## Pipeline error boundaries

Cuando hay pasos que pueden fallar independientemente, cada paso tiene su propio catch:

```js
try {
  const task = await prisma.task.findFirst(...);  // necesario, se await
} catch (err) {
  logger.error({ err }, 'notifyComment failed (outer)');
}

// Cada notificación individual es fire-and-forget
await Promise.all(
  targets.map((userId) =>
    createAndPush({ userId, ... }).catch((err) => logger.error({ err }, 'notifyComment failed')),
  ),
);
```

## Comentario obligatorio

Cada fire-and-forget tiene un comentario explicando por qué no hay await:

```js
// Fire-and-forget: el archivo quedó marcado como deleted_at en DB,
// si el delete de S3 falla el cron de limpieza lo retomará.
deleteFile(url).catch(() => {});

// Fire-and-forget contract: envolvemos el body entero. Sin este catch,
// un error escapa al caller y aborta la request principal.
notifyComment({ ... }).catch(() => {});
```

## Deliberate asymmetry

| Operación | await | Por qué |
|-----------|-------|---------|
| Insertar notificación en DB | Sí | Es el registro fuente de verdad |
| Push a socket | No | Si el socket está caído, la noti aparece en el próximo fetch |
| Push web | No | Service worker maneja reintentos |
| Telegram | No | La noti ya está en DB, se puede ver desde la UI |
| Audit log | No (setImmediate) | DB separada, no debe latenciar la request |
| S3 delete | No | El cron de limpieza retoma huérfanos |
| Avatar generation | No | Se genera lazy si no existe |

## Cuándo usarlo

- **Siempre** side effects no críticos deben ser fire-and-forget
- Nunca hacer fire-and-forget en operaciones que cambian el estado fuente de verdad (DB writes)
- El comentario de "por qué es seguro" no es opcional — es el contrato que permite al próximo dev entender el riesgo

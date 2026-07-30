# Multi-Channel Notifications

## Patrón createAndPush

Cada notificación se crea en DB y se despacha a múltiples canales en una sola función:

```js
async function createAndPush({ userId, actorId, type, taskId, commentId, data }) {
  const notif = await prisma.notification.create({
    data: { id: createId(), userId, actorId, type, taskId, commentId, data },
    select: notificationSelect,
  });

  // Canal 1: Socket (tiempo real)
  getIo()?.to('user:' + userId).emit('notification:new', { notification: notif });

  // Canal 2: Web push
  pushNotification(userId, notif).catch((err) => {
    logger.error({ err }, 'pushNotification failed');
  });

  // Canal 3: Telegram (solo MENTION y ASSIGNED)
  if (type === 'MENTION' || type === 'ASSIGNED') {
    pushTelegramNotify(userId, notif).catch((err) => {
      logger.error({ err }, 'pushTelegramNotify failed');
    });
  }

  return notif;
}
```

## Fire-and-forget discipline

Cada canal se maneja con `.catch()` individual. Si un canal falla, los otros igual se entregan:

```js
notifyMention({ ... }).catch(() => {});       // no aborta si Telegram falla
notifyComment({ ... }).catch(() => {});       // no aborta si el find de task falla
```

## Reaction collapse dedup

Las reacciones son la acción más barata del producto. Colapsar notificaciones evita spam:

```js
export async function notifyReaction({ actorId, recipientId, commentId, teamMessageId, ... }) {
  // Buscar existing unread del mismo actor sobre el mismo comment/message
  const existing = await prisma.notification.findFirst({
    where: {
      userId: recipientId, actorId, type: 'REACTION', readAt: null,
      ...(commentId ? { commentId } : { teamMessageId }),
    },
  });

  if (existing) {
    // Update in-place: refresca timestamp y data, no crea nueva fila
    await prisma.notification.update({
      where: { id: existing.id },
      data: { data, createdAt: new Date() },
    });
    getIo()?.to('user:' + recipientId).emit('notification:new', { notification: notif });
    return;
  }

  await createAndPush({ ... });
}
```

## Web push dedup via `tag`

Service worker usa el `tag` del push event para evitar duplicados en el navegador:

```js
// push web usa tag = `notification:${notif.id}`
registration.showNotification(title, { tag: `notification:${notif.id}`, ... });
```

## Prisma schema

```prisma
model Notification {
  id          String   @id
  userId      String   @map("user_id")
  actorId     String?  @map("actor_id")
  type        NotificationType
  taskId      String?  @map("task_id")
  commentId   String?  @map("comment_id")
  data        Json     @default("{}")
  readAt      DateTime? @map("read_at")
  createdAt   DateTime @default(now()) @map("created_at")

  @@index([userId, createdAt(sort: desc)])
  @@index([userId, readAt])
  @@map("notifications")
}

enum NotificationType {
  MENTION
  COMMENT
  ASSIGNED
  STATUS_CHANGED
  REACTION
  DIRECT_MESSAGE
  MEETING_PROPOSAL
  RED_FLAG_PROPOSED
  RED_FLAG_OBJECTED
  RED_FLAG_BLOCKED
}
```

## Cuándo usarlo

- Cualquier sistema con múltiples canales de notificación (socket + push + Telegram + email)
- Cuando necesitas colapsar notificaciones ruidosas (reacciones, status changes)
- Siempre con fire-and-forget por canal para que un canal caído no bloquee a los demás

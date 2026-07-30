# Optimistic UI with Snapshot/Rollback

## Patrón

En stores Pinia con mutaciones que requieren confirmación del servidor, se aplica el cambio inmediatamente y se revierte si la request falla. El usuario percibe instantaneidad.

## Snapshot antes de mutar

```js
async markRead(id) {
  const idx = this.items.findIndex((x) => x.id === id);
  if (idx === -1) return;
  if (this.items[idx].readAt) return;  // no-op si ya leido

  const prev = { ...this.items[idx] };         // snapshot

  this.items[idx].readAt = new Date().toISOString();  // aplicar
  this.unreadCount = Math.max(0, this.unreadCount - 1);
  if (this.filter === 'unread') this.items.splice(idx, 1);

  try {
    await useApi().post(`/notifications/${id}/read`);  // confirmar
  } catch(err) {
    // Rollback
    if (this.filter === 'unread') this.items.splice(idx, 0, prev);
    else this.items[idx] = prev;
    this.unreadCount++;
  }
}
```

Pasos:
1. **Snapshot**: clonar el item (`const prev = { ...this.items[idx] }`).
2. **Apply**: mutar el estado local inmediatamente.
3. **API call**: la request real.
4. **Rollback**: si falla, restaurar snapshot.

## Bulk: snapshot completo

```js
async markManyRead(ids) {
  const snapshot = this.items.map((it) => ({ ...it }));  // full snapshot
  const prevUnread = this.unreadCount;

  // Apply
  for (const it of this.items) {
    if (ids.has(it.id) && !it.readAt) it.readAt = now;
  }
  this.unreadCount -= toDecrement;
  if (this.filter === 'unread') this.items = this.items.filter((it) => !ids.has(it.id));

  try {
    await useApi().post('/notifications/read-bulk', { ids });
  } catch(err) {
    this.items = snapshot;   // rollback completo
    this.unreadCount = prevUnread;
  }
}
```

Para operaciones bulk, snapshot de **todo** el array. No importa si es caro: las notificaciones son < 100 items.

## Filter-aware mutations

Cuando el filtro activo excluiría al item mutado, se remueve del array local (imita lo que haría un refetch). En el rollback hay que re-insertarlo en la posición correcta:

```js
// Filter-aware removal
if (this.filter === 'unread') this.items.splice(idx, 1);

// Rollback: re-insert
if (this.filter === 'unread') this.items.splice(idx, 0, prev);
else this.items[idx] = prev;
```

## PushNew: inserción condicional

```js
pushNew(notif) {
  if (!notif.readAt) this.unreadCount++;
  const matchesFilter =
    this.filter === 'all' ||
    (this.filter === 'unread' && !notif.readAt) ||
    (this.filter === 'read' && notif.readAt);
  if (matchesFilter) {
    this.items = [notif, ...this.items].slice(0, 100);
  }
}
```

No inserta si el item no pasa el filtro actual. Evita que aparezcan notificaciones leídas en la vista "unread".

## Error handling sin romper tests

Toast y i18n son cargas asíncronas lazy para que tests que no los necesitan no fallen:

```js
async function _toastError(key) {
  try {
    const { toast } = await import('vue-sonner');
    let msg = key;
    try {
      if (typeof useNuxtApp === 'function') {
        const app = useNuxtApp();
        if (app?.$i18n?.t) msg = app.$i18n.t(key);
      }
    } catch(_) {}
    toast.error(msg);
  } catch(_) {}  // noop en tests
}
```

## Cuándo usarlo

- Mutaciones que el usuario ve inmediatamente (toggle read/unread, favoritos, reacciones).
- Operaciones con baja probabilidad de error (el servidor acepta casi siempre).
- No usar cuando la consistencia es crítica (pagos, transfers) o cuando el servidor puede rechazar por reglas de negocio no replicadas en el cliente.

# Outbound Idempotency con MySQL

## Patrón try-INSERT / conditional-UPDATE

Para evitar enviar un mensaje duplicado (email, Telegram, WhatsApp), se genera una key SHA-1 del contenido y se intenta insertar. Si la key ya existe y está vigente, se descarta. Si está expirada, se reclama atómicamente.

## keyFor — key hashing estable

```js
export function keyFor({ accountId = '', channel = '', to = '', text = '' }) {
  return createHash('sha1')
    .update(`${accountId}|${channel}|${to}|${text}`)
    .digest('hex');
}
```

40 hex chars, cabe en `VARCHAR(191)`.

## markIfNew — atomic dedup

```js
export async function markIfNew(key, { ttlMs = 24 * 60 * 60 * 1000, now = () => Date.now() } = {}) {
  const t = now();
  const cutoff = t - ttlMs;

  try {
    await prisma.$executeRawUnsafe(
      'INSERT INTO outbound_idempotency (`key`, marked_at) VALUES (?, ?)',
      key, t,
    );
    return true; // fresh insert — primera vez
  } catch (e) {
    const isDuplicate = e?.code === 'P2010' && /\b1062\b/.test(String(e?.message));
    if (!isDuplicate) throw e;

    // Key exists. Claim only if expired. InnoDB row-lock asegura un solo winner.
    const updated = await prisma.$executeRawUnsafe(
      'UPDATE outbound_idempotency SET marked_at = ? WHERE `key` = ? AND marked_at < ?',
      t, key, cutoff,
    );
    return updated > 0;
  }
}
```

## unmark — release on failure

Si el envío falla después de `markIfNew` = true, se libera la key para que el retry pueda reclamarla:

```js
export async function unmark(key) {
  await prisma.$executeRawUnsafe('DELETE FROM outbound_idempotency WHERE `key` = ?', key);
}
```

## Prisma schema

```prisma
model OutboundIdempotency {
  key       String   @id @db.VarChar(191)
  marked_at DateTime @map("marked_at")

  @@map("outbound_idempotency")
}
```

## Flujo completo

```
1. key = keyFor({ accountId, channel, to, text })
2. if (!await markIfNew(key)) → skip (ya enviado, dentro de TTL)
3. try { await send(...) }
   catch { await unmark(key); throw }
4. success → key queda marcada por TTL
```

## Cuándo usarlo

- Envío de notificaciones externas (email, Telegram, SMS, webhook)
- Webhooks idempotentes de terceros (Stripe, etc.)
- Cualquier operación outbound que no deba duplicarse aunque el worker se reinicie

No usar para idempotencia de requests HTTP entrantes — ahí el patrón es guardar `idempotencyKey` en la request y checkear en el handler.

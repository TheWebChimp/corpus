# Template Method para Sync de Datos Externos

## Patrón

Función genérica `syncResource` que recibe `listPath`, `detailPath`, `prismaModel` y `mapFn`. Compara timestamps locale vs remotos, fetcha solo los cambiados, hace upsert, y desactiva los que ya no están en el listado activo.

```js
async function syncResource({ listPath, detailPath, prismaModel, mapFn }) {
  console.log(`[dash-sync] Syncing ${prismaModel}...`)
  const now = new Date()
  const activeList = await dashSyncFetch(listPath)
  const stored = await prisma[prismaModel].findMany({ select: { entityId: true, lastUpdateOn: true } })
  const storedMap = new Map(stored.map((r) => [r.entityId.toLowerCase(), r]))
  const toFetch = activeList.filter((item) => {
    const existing = storedMap.get(item.entityId.toLowerCase())
    if (!existing) return true
    return new Date(item.lastUpdateOn) > new Date(existing.lastUpdateOn)
  })
  console.log(`[dash-sync] ${prismaModel}: ${toFetch.length} to update, ${activeList.length - toFetch.length} unchanged`)
  const details = await fetchDetails(toFetch.map((i) => i.entityId), detailPath)
  for (const detail of details) {
    const mapped = mapFn(detail)
    await prisma[prismaModel].upsert({
      where: { entityId: mapped.entityId },
      update: { ...mapped, isActive: true, lastSyncedAt: now },
      create: { ...mapped, isActive: true, lastSyncedAt: now },
    })
  }
  const toDeactivate = getIdsToDeactivate(stored, activeList)
  if (toDeactivate.length > 0) {
    await prisma[prismaModel].updateMany({
      where: { entityId: { in: toDeactivate } },
      data: { isActive: false },
    })
  }
}

function getIdsToDeactivate(stored, activeList) {
  const activeIds = new Set(activeList.map((i) => i.entityId.toLowerCase()))
  return stored.filter((r) => !activeIds.has(r.entityId.toLowerCase())).map((r) => r.entityId)
}
```

## Uso por recurso

Cada tipo de recurso llama a `syncResource` con sus propios parámetros:

```js
async function syncOffices() {
  await syncResource({ listPath: '/offices/active', detailPath: '/offices', prismaModel: 'dashOffice', mapFn: mapOffice })
}
async function syncAgents() {
  await syncResource({ listPath: '/agents/active', detailPath: '/agents', prismaModel: 'dashAgent', mapFn: mapAgent })
}
async function syncListings() {
  await syncResource({ listPath: '/listings/active', detailPath: '/listings', prismaModel: 'dashListing', mapFn: mapListing })
}
```

## Batching de detalles con tolerancia a fallos

```js
async function fetchDetails(entityIds, detailPath, batchSize = 10) {
  const results = []
  for (let i = 0; i < entityIds.length; i += batchSize) {
    const batch = entityIds.slice(i, i + batchSize)
    const settled = await Promise.allSettled(batch.map((id) => dashSyncFetch(`${detailPath}/${id}`)))
    for (const result of settled) {
      if (result.status === 'fulfilled') results.push(result.value)
      else console.warn('Dash detail fetch failed:', result.reason?.message)
    }
  }
  return results
}
```

## Cuándo usarlo

- Sincronización programada de APIs externas (cada N minutos vía cron)
- Múltiples recursos que comparten el mismo flujo (list → diff → detail → upsert → deactivate)
- Cuando necesitas tolerancia a fallos por registro sin abortar el sync completo

# Server Lifecycle: Graceful Shutdown + Phased Startup

## Phased Startup: listen first, load later

El servidor escucha HTTP lo antes posible (~200ms) y todo lo demás corre en background. El usuario/health-check recibe respuesta aunque workers y seed no hayan terminado.

```js
async function start() {
  await initModuleLoader();
  attachDynamicRouter(app);  // devuelve 503 hasta initDynamicRouter()

  const httpServer = app.listen(config.port, () => {
    logger.info(`API running on port ${ config.port }`);
  });

  // Background: workers + dynamic router build + seed + backfill
  const tasks = [initDynamicRouter()];
  if (process.env.SKIP_WORKERS === '1') {
    logger.info('SKIP_WORKERS=1 — skipping queue workers');
  } else {
    tasks.push(startSummaryWorker(), startEmbeddingWorker(), ...);
  }
  Promise.all(tasks)
    .then(() => logger.info('[boot] background init complete'))
    .catch((err) => logger.error({ err }, '[boot] background init failed'));

  // Seed module definitions (also background)
  (async () => {
    for (const def of getModuleDefinitions()) {
      await moduleService.seedModuleDefinition(def);
    }
  })();
}
```

## Env var para dev speed

`SKIP_WORKERS=1` salta workers pesados (BullMQ, cron, etc.) pero igual construye el dynamic router y seed. Reduce startup de ~10s a ~500ms.

```bash
SKIP_WORKERS=1 yarn dev
```

## Graceful shutdown: drain all DB connections

Un solo handler `shutdown(signal)` que cierra conexiones en orden:

```js
async function shutdown(signal) {
  logger.info(`${signal} received, closing connections...`);
  try {
    await prisma.$disconnect();                // Prisma principal
    const { disconnectAuditPrisma } = await import('./middleware/auditLog.js');
    await disconnectAuditPrisma();             // Audit-log Prisma (MariaDB)
    const { destroyKnex } = await import('./modules/knex.js');
    await destroyKnex();                       // Knex legacy
  } catch {}
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
```

## Signal handling pattern

| Signal | Origen | Acción |
|--------|--------|--------|
| SIGTERM | Docker/K8s, `pm2`, `docker stop` | Shutdown completo |
| SIGINT | Ctrl+C en terminal | Shutdown completo |

## Cuándo usarlo

- **Siempre en producción.** Sin shutdown graceful, K8s mata el pod abruptamente y las conexiones DB quedan abiertas hasta timeout.
- Usar `SKIP_WORKERS=1` en desarrollo local para evitar esperar BullMQ/IORedis en cada restart.
- La dynamic-router que devuelve 503 hasta lista es optativa, pero evita errores 404 durante startup.

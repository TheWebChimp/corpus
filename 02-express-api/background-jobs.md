# Background jobs

## BullMQ (Scarlett)

Scarlett tiene 10+ queues con workers para tareas pesadas. Usa un módulo `queue.js` compartido:

```js
import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import config from '../config/index.js';
import logger from '../utils/logger.js';

let connection;

function getConnection() {
  if (!connection) {
    connection = new IORedis(config.redis.url, { maxRetriesPerRequest: null });
    connection.on('error', (err) => {
      logger.warn({ err: err.message }, 'Redis connection error');
    });
  }
  return connection;
}

function createQueue(name) {
  return new Queue(name, { connection: getConnection() });
}

function createWorker(name, processor) {
  const worker = new Worker(name, processor, { connection: getConnection() });
  worker.on('completed', (job) => logger.info({ jobId: job.id, queue: name }, 'Job completed'));
  worker.on('failed', (job, err) => logger.error({ jobId: job?.id, queue: name, err }, 'Job failed'));
  return worker;
}
```

Queues en Scarlett: `conversationSummary`, `contextEmbedding`, `cronWorker`, `cronRetention`, `clawRuntimeSweep`, `inboxDelivery`, `inboxRelay`, `inboxAutoDetect`, `paymentReminder`, `inboxSnooze`.

Cron scheduler con repeatables:

```js
async function upsertRepeat(job) {
  const q = getQueue();
  if (job.repeatKey) await q.removeRepeatableByKey(job.repeatKey);

  const opts = {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: 100,
    removeOnFail: 50,
  };

  if (job.scheduleKind === 'CRON') opts.repeat = { pattern: job.scheduleExpr, tz: job.timezone };
  if (job.scheduleKind === 'INTERVAL' && job.scheduleInterval > 0) {
    opts.repeat = { every: job.scheduleInterval * 1000 };
  }

  return q.add('cron-tick', { cronJobId: job.id }, opts);
}
```

## BullMQ (Jom)

Jom usa queues más simples con lazy initialization y test overrides:

```js
import { Queue } from 'bullmq';
import { getRedis } from '../utils/redis.js';

const _queues = new Map();

export function getQueue(name) {
  if (_queues.has(name)) return _queues.get(name);
  const queue = new Queue(name, { connection: getRedis() });
  _queues.set(name, queue);
  return queue;
}
```

Workers con eventos:

```js
import { Worker } from 'bullmq';

export function startLeadNotifyWorker() {
  const worker = new Worker(QUEUE_NAMES.LEAD_NOTIFY, handleLeadNotify, {
    connection: getRedis(),
  });
  worker.on('failed', (job, err) => {
    logger.warn({ jobId: job?.id, err: err?.message }, 'lead.notify job failed');
  });
  return worker;
}
```

## node-cron (Centurion, SirDashboard)

### Centurion — nightly sync a las 3am

```js
import cron from 'node-cron';

const expr = process.env.SYNC_CRON || '0 3 * * *';
const tz = process.env.SYNC_TIMEZONE || 'America/Mexico_City';

if (cron.validate(expr)) {
  cron.schedule(expr, async () => {
    log.info('cron', 'starting nightly sync', { expr, tz });
    try {
      const r = await runSync({ trigger: 'cron' });
      log.info('cron', 'sync done', { syncId: r.syncId, status: r.status });
    } catch (err) {
      log.error('cron', 'sync failed', { err });
    }
  }, { timezone: tz });
}
```

También tiene un sync de propiedades a las 4am y reconcilación de huérfanos al startup.

### SirDashboard — dash sync a las 6am, 2pm, 10pm

```js
cron.schedule('0 6,14,22 * * *', () => {
  console.log('[cron] Running scheduled Dash sync');
  syncAll().catch((err) => console.error('[cron] Dash sync error:', err.message));
});

// Initial sync si las tablas están vacías
prisma.dashOffice.count().then((count) => {
  if (count === 0) {
    syncAll().catch((err) => console.error('[startup] Dash sync error:', err.message));
  }
});
```

## Recomendación

| Herramienta | Cuándo usarla | Ejemplos reales |
|-------------|---------------|-----------------|
| BullMQ | Procesamiento pesado, retry con backoff, colas múltiples | Scarlett (10+ workers), Jom (leadNotify, corpusReindex) |
| node-cron | Tareas periódicas simples, sync programados | Centurion (nightly 3am), SirDashboard (dash 6/14/22) |

Usar BullMQ para todo lo que requiera encolado con retry y persistencia. Usar node-cron solo para tareas periódicas livianas que no necesitan cola (y que pueden perderse si el proceso se cae).

Scarlett combina ambos: node-cron para el tick schedule, que encola jobs en BullMQ para ejecución con retry.

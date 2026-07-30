# Logging con Pino

## Configuración base

```js
import pino from 'pino';
import config from '../config/index.js';

const logger = pino({
  level: config.nodeEnv === 'test' ? 'silent' : (process.env.LOG_LEVEL || 'info'),
  transport:
    config.nodeEnv === 'development'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
});

export default logger;
```

- Test: `silent` — no genera output.
- Development: `pino-pretty` con colores.
- Production: JSON estructurado (formato default de Pino).
- Nivel configurable vía `LOG_LEVEL`.

## Request Context con AsyncLocalStorage

### Jom

```js
import { AsyncLocalStorage } from 'node:async_hooks';
import { createId } from '@paralleldrive/cuid2';

const requestStore = new AsyncLocalStorage();

export function requestContext(req, res, next) {
  const context = {
    requestId: req.headers['x-request-id'] || createId(),
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
    adminId: null,
  };
  res.setHeader('x-request-id', context.requestId);
  requestStore.run(context, () => next());
}

export function getRequestContext() {
  return requestStore.getStore() || {};
}

export function setAdminId(adminId) {
  const ctx = requestStore.getStore();
  if (ctx) ctx.adminId = adminId;
}
```

Jom setea `x-request-id` en el response header para trazabilidad.

### Scarlett

```js
import { AsyncLocalStorage } from 'node:async_hooks';
import { createId } from '@paralleldrive/cuid2';

const requestStore = new AsyncLocalStorage();

function requestContext(req, res, next) {
  const context = {
    requestId: req.headers['x-request-id'] || createId(),
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
    userId: null,
    tenantId: null,
    performerType: 'SYSTEM',
  };
  requestStore.run(context, () => next());
}

function getRequestContext() {
  return requestStore.getStore() || {};
}

function setRequestContext(updates) {
  const store = requestStore.getStore();
  if (store) Object.assign(store, updates);
}
```

Scarlett trackea `userId`, `tenantId` y `performerType` además del `requestId`.

## Lo que NO hacer

Centurion usa un logger JSON custom:

```js
// No recomendado — falta estructura, rotación, niveles estándar
function ts() { return new Date().toISOString(); }
function emit(lvl, ctx, msg, data) {
  const entry = { ts: ts(), lvl, ctx, msg, ...data };
  const out = JSON.stringify(entry);
  if (lvl === 'error') console.error(out);
  else if (lvl === 'warn') console.warn(out);
  else console.log(out);
}
export const log = { info: ..., warn: ..., error: ... };
```

SirDashboard usa `console.log` directamente.

## Recomendación

Usar Pino con `requestContext`. El context store permite loguear requestId, userId y tenantId sin pasarlos explícitamente por cada función.

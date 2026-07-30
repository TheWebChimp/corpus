# Prisma Middleware

## Soft Delete (vía params/next — legado)

Scarlett usa el sistema de middleware de Prisma (params/next) para soft delete. Este es el approach legacy previo a `$extends`.

```js
const SOFT_DELETE_MODELS = ['Tenant', 'User', 'ApiKey'];

async function softDeleteMiddleware(params, next) {
  if (!SOFT_DELETE_MODELS.includes(params.model)) {
    return next(params);
  }

  if (params.action === 'delete') {
    params.action = 'update';
    params.args.data = { deletedAt: new Date() };
    return next(params);
  }

  if (params.action === 'deleteMany') {
    params.action = 'updateMany';
    if (params.args.data) {
      params.args.data.deletedAt = new Date();
    } else {
      params.args.data = { deletedAt: new Date() };
    }
    return next(params);
  }

  if (['findFirst', 'findMany', 'count'].includes(params.action)) {
    if (!params.args) params.args = {};
    if (!params.args.where) params.args.where = {};
    if (params.args.where.deletedAt === undefined) {
      params.args.where.deletedAt = null;
    }
    return next(params);
  }

  if (params.action === 'findUnique' || params.action === 'findUniqueOrThrow') {
    params.action = 'findFirst';
    if (!params.args) params.args = {};
    if (!params.args.where) params.args.where = {};
    if (params.args.where.deletedAt === undefined) {
      params.args.where.deletedAt = null;
    }
    return next(params);
  }

  return next(params);
}

// Uso: prisma.$use(softDeleteMiddleware)
```

**Nota:** Para proyectos nuevos, usar `$extends` en lugar de `$use` (ver `prisma-client.md`).

## Audit Log

Scarlett usa Prisma middleware para auditar cambios en modelos críticos, con snapshot before/after y lazy client separado para evitar recursión.

```js
import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import config from '../config/index.js';
import { getRequestContext } from './requestContext.js';
import logger from '../utils/logger.js';

const AUDITED_MODELS = ['Tenant', 'User', 'ApiKey', 'TenantModule'];
const WRITE_ACTIONS = ['create', 'update', 'delete', 'upsert'];

// Lazy client para evitar recursión (el audit log se escribe a DB)
let _auditPrisma = null;

function getAuditPrisma() {
  if (!_auditPrisma) {
    const dbUrl = config.database.url.replace(/^mysql:\/\//, 'mariadb://');
    const separator = dbUrl.includes('?') ? '&' : '?';
    const adapterUrl = dbUrl.includes('connection_limit')
      ? dbUrl
      : `${dbUrl}${separator}connection_limit=5`;
    const adapter = new PrismaMariaDb(adapterUrl);
    _auditPrisma = new PrismaClient({ adapter });
  }
  return _auditPrisma;
}

async function auditLogMiddleware(params, next) {
  if (!AUDITED_MODELS.includes(params.model) || !WRITE_ACTIONS.includes(params.action)) {
    return next(params);
  }

  // Snapshot before para updates/deletes
  let before = null;
  if (['update', 'delete'].includes(params.action) && params.args?.where?.id) {
    try {
      const auditPrisma = getAuditPrisma();
      const modelName = params.model.charAt(0).toLowerCase() + params.model.slice(1);
      before = await auditPrisma[modelName].findUnique({ where: { id: params.args.where.id } });
    } catch {
      // Snapshot falló — continuar sin él
    }
  }

  const result = await next(params);

  // Log asíncrono (no bloquea la request)
  setImmediate(async () => {
    try {
      const ctx = getRequestContext();
      const entityId = result?.id || params.args?.where?.id || 'unknown';
      const tenantId = result?.tenantId || before?.tenantId || ctx.tenantId;
      if (!tenantId) return;

      let action;
      if (params.action === 'create') action = 'CREATE';
      else if (params.action === 'delete') action = 'DELETE';
      else if (params.action === 'update' && params.args?.data?.deletedAt) action = 'DELETE';
      else action = 'UPDATE';

      const changes = {};
      if (before && result) {
        for (const key of Object.keys(result)) {
          if (['createdAt', 'updatedAt'].includes(key)) continue;
          if (JSON.stringify(before[key]) !== JSON.stringify(result[key])) {
            changes[key] = { old: before[key], new: result[key] };
          }
        }
      } else if (params.action === 'create') {
        for (const key of Object.keys(result || {})) {
          if (['createdAt', 'updatedAt'].includes(key)) continue;
          changes[key] = { old: null, new: result[key] };
        }
      }

      const auditPrisma = getAuditPrisma();
      await auditPrisma.auditLog.create({
        data: {
          tenantId,
          entity: params.model,
          entityId: String(entityId),
          action,
          changes,
          performedBy: ctx.userId || null,
          performedByType: ctx.performerType || 'SYSTEM',
          ipAddress: ctx.ipAddress || null,
          userAgent: ctx.userAgent || null,
        },
      });
    } catch (err) {
      logger.error({ err }, 'Audit log write failed');
    }
  });

  return result;
}
```

## Uso

```js
// prisma/prisma.js
import { PrismaClient } from '@prisma/client';
import { softDeleteMiddleware } from './middleware/softDelete.js';
import { auditLogMiddleware } from './middleware/auditLog.js';

const prisma = new PrismaClient();
prisma.$use(softDeleteMiddleware);
prisma.$use(auditLogMiddleware);

export default prisma;
```

El orden de `$use` importa: soft delete debe ejecutarse antes que audit log para que el snapshot refleje el estado real (no el soft-deleteado).

## Recomendación

Usar `$extends` para soft delete (ver `prisma-client.md`). Usar el middleware approach solo para audit log donde se necesita el `params` + `next` para comparar before/after. El lazy client separado previene recursión al escribir el log.

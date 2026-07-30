# Multi-tenant Data Isolation (franquicia-scope)

Patrón para aislar queries por franquicia en un sistema multi-tenant. El cliente envía `X-Franquicia-Id` header, el middleware valúa el acceso vía tabla pivote `UserFranquicia`, y helpers construyen cláusulas WHERE de Prisma.

## Middleware: loadFranquiciaScope

```js
import prisma from '../lib/prisma.js';

const HEADER = 'x-franquicia-id';

export async function loadFranquiciaScope(req, res, next) {
  const raw = req.headers[HEADER];
  const fid = raw != null ? Number(raw) : null;
  if(!fid || !Number.isInteger(fid) || fid <= 0) {
    req.franquiciaId = null;
    return next();
  }
  if(req.user.role === 'ADMIN') {
    req.franquiciaId = fid;
    return next();
  }
  const access = await prisma.userFranquicia.findUnique({
    where: { userId_franquiciaId: { userId: req.user.id, franquiciaId: fid } },
  });
  if(!access) return res.status(403).json({ error: 'franquicia_inaccesible' });
  req.franquiciaId = fid;
  next();
}

export function requireFranquiciaScope(req, res, next) {
  if(!req.franquiciaId) {
    return res.status(400).json({ error: 'franquicia_requerida' });
  }
  next();
}
```

## Helpers: franquiciaWhereFor

```js
import prisma from './prisma.js'

export async function getUserFranquiciaIds(userId) {
  const accesos = await prisma.userFranquicia.findMany({
    where: { userId },
    select: { franquiciaId: true },
  })
  return accesos.map(a => a.franquiciaId)
}

export async function franquiciaWhereFor(req, field = 'franquiciaId') {
  const rawQuery = req.query?.franquiciaId
  const queryId = rawQuery != null && rawQuery !== '' ? parseInt(rawQuery, 10) : null
  const hasQuery = queryId != null && !Number.isNaN(queryId)
  if (req.user.role === 'ADMIN') {
    if (hasQuery) return { [field]: queryId }
    if (req.franquiciaId) return { [field]: req.franquiciaId }
    return {}
  }
  if (hasQuery) {
    const allowedIds = await getUserFranquiciaIds(req.user.id)
    if (allowedIds.includes(queryId)) return { [field]: queryId }
    return { [field]: { in: [] } }
  }
  if (req.franquiciaId) return { [field]: req.franquiciaId }
  const ids = await getUserFranquiciaIds(req.user.id)
  return { [field]: { in: ids } }
}

export function assertCanWriteFranquicia(req, franquiciaId) {
  if (req.user.role === 'ADMIN') return true
  return franquiciaId === req.franquiciaId
}
```

## Flujo

```
1. request → X-Franquicia-Id header
2. loadFranquiciaScope() → verifica UserFranquicia pivot (admin bypass)
3. requireFranquiciaScope() → rechaza si falta (opcional)
4. Handler usa franquiciaWhereFor(req) en prisma.findMany({ where: franquiciaWhereFor(req) })
5. Mutaciones usan assertCanWriteFranquicia(req, body.franquiciaId)
```

## Cuándo usarlo

- API multi-tenant donde cada franquicia ve solo sus datos
- Usuarios que pueden acceder a múltiples franquicias
- Admin que necesita override para ver/mutar cualquier franquicia
- Query param `?franquiciaId=N` para cross-franquicia (ej. reportes consolidados)

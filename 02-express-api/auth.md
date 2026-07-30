# Autenticación

Se comparan 3 enfoques de proyectos reales.

## Jom (recomendado): `requireAdmin`

Middleware único para admin. Bearer JWT → `verifyAccessToken()` → DB lookup → `req.admin`.

```js
// middleware/auth.js
import { verifyAccessToken } from '../services/authService.js';
import { findById } from '../services/adminService.js';
import { UnauthorizedError, ForbiddenError } from '../utils/errors.js';
import { setAdminId } from './requestContext.js';

export async function requireAdmin(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedError('Missing bearer token');

    const { adminId, role } = verifyAccessToken(token);
    const admin = await findById(adminId);
    if (!admin) throw new UnauthorizedError('Admin no longer exists');

    req.admin = { id: admin.id, email: admin.email, role: admin.role };
    setAdminId(admin.id);
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.admin) return next(new UnauthorizedError('Not authenticated'));
    if (!roles.includes(req.admin.role)) return next(new ForbiddenError('Role not allowed'));
    next();
  };
}
```

**JWT payload (authService.js):**

```js
// issueTokens — access token
{ sub: admin.id, role: admin.role, kind: 'access' }

// refresh token
{ sub: admin.id, kind: 'refresh' }
```

```js
export function issueTokens(admin) {
  const accessToken = jwt.sign(
    { sub: admin.id, role: admin.role, kind: 'access' },
    config.adminJwt.secret,
    { expiresIn: config.adminJwt.expiresIn },
  );
  const refreshToken = jwt.sign(
    { sub: admin.id, kind: 'refresh' },
    config.adminJwt.refreshSecret,
    { expiresIn: config.adminJwt.refreshExpiresIn },
  );
  return { accessToken, refreshToken };
}
```

**Ventajas:** simple, un solo strategy, validación con DB lookup (revocación inmediata), rol en el payload para `requireRole`.

## Scarlett (complejo): Identity model + multi-strategy

Scarlett usa un modelo de **Identidad unificada**: un `Identity` (email + passwordHash) puede tener múltiples `User` (uno por tenant), más un `AdminUser` opcional, más un `Partner` opcional. Esto permite login único con acceso a múltiples workspaces.

### Login flow

```js
// POST /auth/login
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma.js';
import config from '../config/index.js';
import { UnauthorizedError } from '../utils/errors.js';

function generateTokens(user, identityId) {
  const accessToken = jwt.sign(
    { userId: user.id, tenantId: user.tenantId, identityId, role: user.role },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn },
  );
  const refreshToken = jwt.sign(
    { userId: user.id, tenantId: user.tenantId, identityId, type: 'refresh' },
    config.jwt.refreshSecret,
    { expiresIn: config.jwt.refreshExpiresIn },
  );
  return { accessToken, refreshToken };
}

async function login({ email, password }) {
  // 1. Buscar identity por email
  const identity = await prisma.identity.findFirst({ where: { email, deletedAt: null } });
  if (!identity) throw new UnauthorizedError('Invalid credentials');
  
  // 2. Verificar password con bcrypt
  const valid = await bcrypt.compare(password, identity.passwordHash);
  if (!valid) throw new UnauthorizedError('Invalid credentials');

  // 3. Buscar memberships activas (User por tenant)
  const memberships = await prisma.user.findMany({
    where: { identityId: identity.id, deletedAt: null, archivedAt: null, tenant: { deletedAt: null, archivedAt: null } },
    include: { tenant: true },
    orderBy: { lastLoginAt: 'desc' },
  });

  // 4. Detectar si es super admin
  let isSuperAdmin = false;
  let adminToken;
  let adminProfile;
  if (identity.isSuperAdmin) {
    const admin = await prisma.adminUser.findFirst({ where: { identityId: identity.id, archivedAt: null } });
    if (admin) {
      isSuperAdmin = true;
      adminToken = generateAdminTokens(admin);
    }
  }

  // 5. Detectar si es partner
  const partnerRow = await prisma.partner.findFirst({ where: { identityId: identity.id, active: true } });

  // 6. Usar la primera membership activa como default
  const active = memberships[0];
  await prisma.user.update({ where: { id: active.id }, data: { lastLoginAt: new Date() } });

  const tokens = generateTokens(active, identity.id);
  return {
    tenant: { id: active.tenant.id, name: active.tenant.name, slug: active.tenant.slug },
    user: { id: active.id, email: active.email, name: active.name, role: active.role, avatarUrl: identity.avatarUrl ?? active.avatarUrl },
    workspaces: memberships.map((u) => ({
      tenantId: u.tenantId, slug: u.tenant.slug, name: u.tenant.name, role: u.role,
    })),
    isSuperAdmin,
    partner: partnerRow ? { id: partnerRow.id, name: partnerRow.name, slug: partnerRow.slug } : null,
    ...(adminToken ? { adminToken } : {}),
    ...(adminProfile ? { admin: adminProfile } : {}),
    ...(partnerRow ? { partnerToken: generatePartnerToken(partnerRow, identity.id) } : {}),
    ...tokens,
  };
}
```

### Route setup

```js
import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { authenticate } from '../middleware/auth.js';
import * as authService from '../services/authService.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

router.post('/login', authLimiter, validateBody(loginSchema), async (req, res) => {
  const result = await authService.login(req.body);
  res.json(result);
});

router.post('/refresh', authLimiter, validateBody(refreshSchema), async (req, res) => {
  const tokens = await authService.refreshToken(req.body.refreshToken);
  res.json(tokens);
});

router.post('/switch', authLimiter, authenticate, validateBody(switchSchema), async (req, res) => {
  const result = await authService.switchWorkspace({ identityId: req.user.identityId, tenantId: req.body.tenantId });
  res.json(result);
});
```

### Refresh token

```js
async function refreshToken(token) {
  try {
    const payload = jwt.verify(token, config.jwt.refreshSecret);
    if (payload.type !== 'refresh') throw new Error();
    const user = await prisma.user.findFirst({
      where: { id: payload.userId, tenantId: payload.tenantId, deletedAt: null },
      select: { id: true, tenantId: true, role: true, identityId: true },
    });
    if (!user) throw new UnauthorizedError('User not found');
    return generateTokens(user, payload.identityId ?? user.identityId);
  } catch {
    throw new UnauthorizedError('Invalid refresh token');
  }
}
```

### Middleware: authenticate (auto-detection)

```js
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import prisma from '../utils/prisma.js';
import config from '../config/index.js';
import { UnauthorizedError } from '../utils/errors.js';
import { setRequestContext } from './requestContext.js';

async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  let token;

  if (header && header.startsWith('Bearer ')) {
    token = header.slice(7);
  } else if (req.query && req.query.token) {
    token = req.query.token;  // fallback a query param
  } else {
    throw new UnauthorizedError('Missing authorization header');
  }

  // API keys empiezan con sk_
  if (token.startsWith('sk_')) {
    return authenticateApiKey(token, req, res, next);
  }

  return authenticateJwt(token, req, res, next);
}

async function authenticateJwt(token, req, res, next) {
  const payload = jwt.verify(token, config.jwt.secret);
  if (payload.type || !payload.tenantId) throw new UnauthorizedError('Invalid token type');
  req.user = payload;
  req.tenantId = payload.tenantId;
  setRequestContext({ userId: payload.userId, tenantId: payload.tenantId, performerType: 'USER' });
  next();
}

async function authenticateApiKey(key, req, res, next) {
  const keyHash = crypto.createHash('sha256').update(key).digest('hex');
  const apiKey = await prisma.apiKey.findFirst({
    where: { keyHash, deletedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
  });
  if (!apiKey) throw new UnauthorizedError('Invalid API key');
  req.tenantId = apiKey.tenantId;
  setRequestContext({ tenantId: apiKey.tenantId, performerType: 'OPENCLAW' });
  next();
}
```

### Variantes de middleware

| Middleware | Uso |
|-----------|-----|
| `authenticate` | User JWT o API key |
| `authenticateAdmin` | Admin JWT (secreto separado, `role: 'SUPER_ADMIN'`) |
| `authenticatePartner` | Partner JWT (`type: 'partner'`) |
| `authenticateFlexible` | Admin JWT → fallback a user JWT — para rutas compartidas admin/tenant |
| `requireRole(...roles)` | Autorización: solo roles específicos |
| `requireAdminOrRole(...roles)` | Admin pasa siempre, o requiere rol específico |
| `enforceTenantSlugScope` | Previene que un token acceda a datos de otro tenant vía slug |

### JWT payloads

| Tipo | Payload | Secret |
|------|---------|--------|
| User access | `{ userId, tenantId, identityId, role }` | `config.jwt.secret` |
| User refresh | `{ userId, tenantId, identityId, type: 'refresh' }` | `config.jwt.refreshSecret` |
| Admin access | `{ adminId, role: 'SUPER_ADMIN' }` | `config.adminJwt.secret` |
| Admin refresh | `{ adminId, type: 'admin_refresh' }` | `config.adminJwt.refreshSecret` |
| Partner | `{ partnerId, identityId, type: 'partner' }` | `config.jwt.secret` |

## Centurion / SirDashboard (simple, no recomendado)

```js
export async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  try {
    const token = header.split(' ')[1];
    const decoded = verifyAccessToken(token);
    const user = await prisma.user.findUnique({ where: { id: decoded.id }, ... });
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}
```

**Por qué no recomendado:** usa `return res.status().json()` en lugar de lanzar `AppError`, lo que impide que el `errorHandler` centralizado maneje la respuesta. Mezcla responsabilidades.

## Recomendación

| Aspecto | Jom | Scarlett | Centurion |
|---------|-----|----------|-----------|
| Complejidad | Baja | Alta | Baja |
| Strategies | 1 (admin) | 4 (user, admin, API key, partner) | 1 (user) |
| Identity model | Directa (admin) | Identity unificada (multi-workspace) | Directa (user) |
| Workspace switch | No | `POST /auth/switch` | No |
| Error handling | AppError | AppError | res.json directo |
| DB lookup | Sí | Sí | Sí |
| Refresh token | `kind: 'refresh'` | `type: 'refresh'` | `kind: 'refresh'` |

Usar el patrón de **Jom** para proyectos admin simples. Usar **Scarlett** cuando necesites multi-tenant con múltiples strategies (user JWT + API keys + admin) y soporte de workspace switching.

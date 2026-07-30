# Manejo de errores

## Jerarquía AppError

Definición base y subclases. Jom usa `details` como parámetro opcional del constructor; Scarlett lo setea como propiedad.

### Jom

```js
export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    if (details !== undefined) this.details = details;
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed', details) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Conflict') {
    super(message, 409, 'CONFLICT');
  }
}
```

### Scarlett (variante con más subclases)

```js
class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

class NotFoundError extends AppError {
  constructor(entity = 'Resource') {
    super(`${entity} not found`, 404, 'NOT_FOUND');
  }
}

class ValidationError extends AppError {
  constructor(message = 'Validation failed', details = null) {
    super(message, 400, 'VALIDATION_ERROR');
    this.details = details;
  }
}
```

Scarlett añade: `ModuleNotEnabledError` (403), `ModulePendingSetupError` (503), `ExternalServiceError` (502), `NotProvisionedError` (412), `PreconditionFailedError` (412).

## errorHandler middleware

### Jom

```js
import { Prisma } from '@prisma/client';
import logger from '../utils/logger.js';
import { AppError } from '../utils/errors.js';

export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) },
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = err.meta?.target;
      const field = Array.isArray(target) ? target.join(', ') : target;
      return res.status(409).json({
        error: { code: 'CONFLICT', message: `Unique constraint violation${field ? ` on: ${field}` : ''}` },
      });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Record not found' } });
    }
  }

  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: { code: 'FILE_TOO_LARGE', message: `File exceeds size limit (${err.field || 'file'})` },
    });
  }

  logger.error({ err }, 'Unhandled error');
  return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
}
```

### Scarlett (variante con más códigos Prisma)

```js
import logger from '../utils/logger.js';
import { AppError } from '../utils/errors.js';
import pkg from '@prisma/client';
const { Prisma } = pkg;

function errorHandler(err, req, res, next) {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: { code: 'CONFLICT', message: `Unique constraint violation on: ${field}` } });
    }
    if (err.code === 'P2003') {
      return res.status(400).json({ error: { code: 'FOREIGN_KEY_ERROR', message: `Foreign key constraint failed on: ${field}` } });
    }
    if (err.code === 'P2014') {
      return res.status(400).json({ error: { code: 'RELATION_ERROR', message: 'Required relation violation' } });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Resource not found' } });
    }
  }

  if (err instanceof AppError) {
    logger.warn({ err, statusCode: err.statusCode }, err.message);
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message, details: err.details || undefined },
    });
  }

  logger.error({ err }, 'Unhandled error');
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } });
}
```

## Mapeo de errores Prisma

| Código Prisma | HTTP | Código interno |
|---------------|------|----------------|
| P2002 | 409 CONFLICT | Unique constraint violation |
| P2003 | 400 BAD_REQUEST | Foreign key constraint failed |
| P2014 | 400 BAD_REQUEST | Required relation violation |
| P2025 | 404 NOT_FOUND | Record not found |

## Lo que NO hacer

Centurion y SirDashboard manejan errores de auth con `res.status().json()` directo en cada middleware:

```js
// No recomendado
if (!header || !header.startsWith('Bearer ')) {
  return res.status(401).json({ error: 'No token provided' });
}
```

Esto impide que el `errorHandler` centralizado loguee y standardice las respuestas de error.

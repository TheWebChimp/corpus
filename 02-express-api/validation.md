# Validación con Zod

## Patrón canónico (Centurion / SirDashboard)

```js
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: result.error.flatten().fieldErrors,
      });
    }
    req.validated = result.data;
    next();
  };
}
```

Uso en ruta:

```js
import { z } from 'zod';
import { validate } from '../middleware/validate.js';

const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  role: z.enum(['ADMIN', 'USER']),
});

router.post('/users', validate(createUserSchema), handler);
```

## Variante Scarlett: `validateBody` y `validateQuery`

Scarlett lanza `ValidationError` (que cae en el `errorHandler`) en lugar de responder directo. Además separa body vs query:

```js
import { ValidationError } from '../utils/errors.js';

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      throw new ValidationError('Validation failed', result.error.flatten().fieldErrors);
    }
    req.body = result.data;
    next();
  };
}

function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      throw new ValidationError('Validation failed', result.error.flatten().fieldErrors);
    }
    req.query = result.data;
    next();
  };
}
```

La variante Scarlett permite que el `errorHandler` standardice el formato de error. Se recomienda usar `validateBody` + `validateQuery` en lugar del `validate` genérico.

## Recomendación

Usar `validateBody` + `validateQuery` de Scarlett (con AppError) en lugar de responder desde el middleware. Esto mantiene la respuesta de error consistente con el `errorHandler` centralizado.

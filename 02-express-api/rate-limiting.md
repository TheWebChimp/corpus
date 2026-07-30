# Rate Limiting

## Patrón Scarlett: express-rate-limit + Redis

Scarlett usa `express-rate-limit` con `rate-limit-redis` para rate limiting en endpoints de auth.

```js
import rateLimit from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { getConnection } from '../jobs/queue.js';

function createRedisStore(prefix) {
  try {
    const client = getConnection();
    return new RedisStore({
      sendCommand: (command, ...args) => client.call(command, ...args),
      prefix,
    });
  } catch {
    return undefined; // fallback a memory store si Redis no está disponible
  }
}

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutos
  max: 15,                     // 15 intentos
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore('rl:auth:'),
  message: {
    error: { code: 'RATE_LIMITED', message: 'Too many attempts, try again later' },
  },
});

const adminAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,  // más restrictivo para admin
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore('rl:admin:'),
  message: {
    error: { code: 'RATE_LIMITED', message: 'Too many attempts, try again later' },
  },
});

export { authLimiter, adminAuthLimiter };
```

Uso en ruta:

```js
import { authLimiter } from '../middleware/rateLimiter.js';

router.post('/auth/login', authLimiter, loginHandler);
```

## Variantes

| Proyecto | Approach |
|----------|----------|
| **Scarlett** | Redis store con fallback a memory. Variantes por endpoint (auth, admin). |
| **Jom** | No implementa rate limiting global. |
| **Centurion / SirDashboard** | No implementan rate limiting. |

## Recomendación

Usar el patrón de Scarlett: `express-rate-limit` + `rate-limit-redis` con ventanas y límites diferentes por sensibilidad del endpoint. El `message` debe seguir el formato `{ error: { code, message } }` del `errorHandler` centralizado.

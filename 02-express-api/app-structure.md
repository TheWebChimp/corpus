# Cadena de middlewares

## Orden canónico (Jom)

```js
import express from 'express';
import path from 'node:path';
import helmet from 'helmet';
import cors from 'cors';
import { requestContext } from './middleware/requestContext.js';
import { errorHandler } from './middleware/errorHandler.js';
import routes from './routes/index.js';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(requestContext);

app.use('/uploads', express.static(path.resolve(process.cwd(), 'packages/api/uploads')));
app.use('/api', routes);

app.get('/', (req, res) => {
  res.json({ service: '@jom/api', ok: true });
});

app.use(errorHandler);

export default app;
```

1. `helmet()` — cabeceras de seguridad. Jom usa `crossOriginResourcePolicy: 'cross-origin'` porque sirve assets cross-origin. Scarlett no pasa opciones.
2. `cors()` o `cors({ origin: true, credentials: true })` — Centurion y SirDashboard usan la variante con credenciales.
3. `express.json({ limit: '2mb' })` — Jom limita a 2MB. Centurion usa 15MB por uploads de assets en base64. Scarlett lo hace condicional (ver variante abajo).
4. `requestContext` — AsyncLocalStorage para request ID, userId, tenantId.
5. Static routes — `/uploads` si se necesita servir archivos.
6. API routes — `/api/v1` (Scarlett) o `/api` (Jom).
7. Health check — ruta GET `/` o `/health`.
8. `errorHandler` — **último** middleware, captura todos los errores.

## Variante Scarlett: body parser condicional para Stripe

Scarlett saltea `express.json()` en la ruta del webhook de Stripe porque necesita el body raw para verificar la firma:

```js
app.use((req, res, next) => {
  if (req.originalUrl === '/api/v1/payments/webhook') {
    next();
  } else {
    express.json()(req, res, next);
  }
});
```

Scarlett también monta rutas públicas (tracking de clicks) en la raíz ANTES de las rutas autenticadas:

```js
app.use('/', trackRouter);
app.use('/api/v1', routes);
app.use('/api/internal', followupsRouter);
```

## server.js

El `server.js` separa la escucha de la definición de la app para testabilidad:

```js
import app from './app.js';
import config from './config/index.js';

const server = app.listen(config.port, () => {
  logger.info({ port: config.port }, 'API started');
});

export { app, server };
```

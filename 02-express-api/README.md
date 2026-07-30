# Express API — Estructura estandarizada

```
packages/api/src/
├── app.js
├── server.js
├── config/
│   ├── index.js
│   └── constants.js
├── middleware/
│   ├── auth.js
│   ├── validate.js
│   ├── errorHandler.js
│   └── requestContext.js
├── routes/
│   ├── index.js
│   ├── auth.js
│   └── ...
├── services/
├── utils/
│   ├── errors.js
│   ├── logger.js
│   └── prisma.js
└── jobs/
```

| Directorio | Propósito |
|------------|-----------|
| `config/` | Parsing de variables de entorno con `required()`, valores default |
| `middleware/` | Cadena de middlewares Express: auth, validación, errores, contexto |
| `routes/` | Definición de rutas Express, agrupadas por dominio |
| `services/` | Lógica de negocio extraída de los handlers de ruta |
| `utils/` | Helpers: errores personalizados, logger Pino, cliente Prisma |
| `jobs/` | Workers BullMQ, tareas cron |

**Framework:** Express 5 con manejo nativo de errores async — no necesita `express-async-errors`.

**Prerrequisito:** este patrón asume un monorepo. Ver `01-monorepo/` para la configuración del workspace.

# Configuración por entorno

## Helper `required()` (Jom)

```js
import '@dotenvx/dotenvx/config';

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

const nodeEnv = process.env.NODE_ENV || 'development';
const isTest = nodeEnv === 'test';

const config = {
  port: parseInt(process.env.API_PORT, 10) || 3000,
  nodeEnv,
  publicToken: process.env.LEAD_INGEST_TOKEN || (isTest ? 'test_public_token' : required('LEAD_INGEST_TOKEN')),
  publicApiBaseUrl: process.env.API_BASE_URL || 'http://localhost:3000',
  database: {
    url: isTest ? (process.env.DATABASE_TEST_URL || process.env.DATABASE_URL) : required('DATABASE_URL'),
  },
  adminJwt: {
    secret: process.env.ADMIN_JWT_SECRET || (isTest ? 'test_secret' : required('ADMIN_JWT_SECRET')),
    refreshSecret: process.env.ADMIN_JWT_REFRESH_SECRET || (isTest ? 'test_refresh_secret' : required('ADMIN_JWT_REFRESH_SECRET')),
    expiresIn: process.env.ADMIN_JWT_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.ADMIN_JWT_REFRESH_EXPIRES_IN || '7d',
  },
  encryption: {
    key: process.env.ENCRYPTION_KEY || (isTest ? '0'.repeat(64) : required('ENCRYPTION_KEY')),
  },
  redis: {
    url: process.env.REDIS_URL || (isTest ? 'redis://localhost:6379/15' : required('REDIS_URL')),
  },
  // ... resto de secciones
};

export default config;
```

**Patrón clave:** `variable || (isTest ? 'test_default' : required('VAR'))`. En test se usan defaults que no tocan servicios reales.

## Scarlett (variante con secciones)

Scarlett organiza el config en secciones sin `required()`. Las variables opcionales tienen fallback, las obligatorias pueden ser `undefined`:

```js
const config = {
  port: parseInt(process.env.PORT, 10) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  database: { url: process.env.DATABASE_URL },
  jwt: {
    secret: process.env.JWT_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  spaces: {
    bucket: process.env.SPACES_BUCKET,
    region: process.env.SPACES_REGION || 'sfo3',
    key: process.env.SPACES_KEY,
    secret: process.env.SPACES_SECRET,
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY,
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  },
  // ...
};
```

Scarlett también usa helpers como `parseGoogleServiceAccount()` para transformar env vars complejas (base64 → JSON parse) y `parseNonNegativeNumber()` para defaults numéricos.

## Lo que NO hacer

Centurion lee `process.env` directamente sin centralizar:

```js
// No recomendado
const ACCESS_SECRET = process.env.JWT_SECRET;
const PORT = process.env.PORT || 3001;
```

Esto dificulta testear, documentar, y validar la configuración.

## Recomendación

Usar el patrón Jom con `required()`. Todas las variables obligatorias fallan rápido al iniciar la app con un mensaje claro. Las variables opcionales tienen defaults razonables. El flag `isTest` permite tests sin configurar infraestructura real.

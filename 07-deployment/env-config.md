# Environment configuration

## Location

Single `.env` en la raíz del repositorio — tanto Scarlett como Jom y Centurion usan esta convención.

## Carga en API

**Scarlett / Jom** — `@dotenvx/dotenvx/config` (import implícito):

```js
import '@dotenvx/dotenvx/config';
```

**SirDashboard** — `dotenv/config`:

```js
import 'dotenv/config';
```

## Carga en Nuxt (dashboard)

En `dev` se pasa el path al `.env` raíz:

```json
// package.json
{
  "scripts": {
    "dev:dashboard": "nuxt dev --dotenv ../../.env"
  }
}
```

En producción, la variable `NUXT_PUBLIC_API_BASE` (o `NUXT_PUBLIC_API_BASE_URL`) se setea en el `ecosystem.config.cjs`:

```js
env: {
  NUXT_PUBLIC_API_BASE: 'https://centurion.chimp.mx/api',
  NUXT_PUBLIC_API_BASE_URL: 'http://localhost:3000/api',
}
```

## Scarlett `.env.example`

```env
# Server
PORT=3000
NODE_ENV=development

# Database
DATABASE_URL="mysql://root:password@localhost:3306/scarlett"

# Redis (uses your existing Redis instance)
REDIS_URL="redis://localhost:6379"

# Partner checkout payments and transactional email
STRIPE_SECRET_KEY=""
STRIPE_PUBLISHABLE_KEY=""
STRIPE_WEBHOOK_SECRET=""
MANDRILL_API_KEY=""
PARTNER_PAYMENT_REMINDER_HOURS=24

# Dev: set to 1 to skip the queue workers (conversation summary, embedding,
# cron, retention, claw runtime sweep) on boot. Useful for iterating on HTTP
# routes that don't touch queues — chops ~500ms-2s off cold start.
# SCARLETT_SKIP_WORKERS=1

# JWT
JWT_SECRET="change-me-in-production"
JWT_REFRESH_SECRET="change-me-too"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"

# Encryption (for API keys, LLM keys at rest)
ENCRYPTION_KEY="32-byte-hex-key-change-in-production"

# Scarlett AI (schema agent + internal tools)
OPENAI_API_KEY=""
SCHEMA_AGENT_MODEL="gpt-4o"

# DigitalOcean Spaces (S3-compatible)
SPACES_BUCKET=""
SPACES_REGION="sfo3"
SPACES_KEY=""
SPACES_SECRET=""
SPACES_CDN_URL=""

# OpenClaw Agent API
OPENCLAW_AGENT_API_URL="https://openclaw.scarlett.rocks/api"
OPENCLAW_AGENT_API_KEY=""

# Google Service Account (Scheduling module)
GOOGLE_SA_CLIENT_EMAIL=scheduling-bot-sa@<project>.iam.gserviceaccount.com
GOOGLE_SA_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nREPLACE_WITH_PRIVATE_KEY\n-----END PRIVATE KEY-----\n"
GOOGLE_WORKSPACE_HUB_EMAIL=scheduling-bot@yourdomain.com
```

## Jom `.env.example`

```env
# --- DB ---
DATABASE_URL=mysql://jom:jom_pw@127.0.0.1:3306/jom
DATABASE_TEST_URL=mysql://jom:jom_pw@127.0.0.1:3306/jom_test

# --- Redis (BullMQ) --- (used in Plan 2)
REDIS_URL=redis://localhost:6379/2

# --- Auth admin (JWT) ---
ADMIN_JWT_SECRET=change_me_32_bytes_min
ADMIN_JWT_REFRESH_SECRET=change_me_32_bytes_min_refresh
ADMIN_JWT_EXPIRES_IN=15m
ADMIN_JWT_REFRESH_EXPIRES_IN=7d

# --- Ingesta desde Chimpclaw --- (used in Plan 2)
LEAD_INGEST_TOKEN=change_me

# --- Host-agent (Chimpclaw control) ---
HOST_AGENT_URL=http://127.0.0.1:18099
HOST_AGENT_TOKEN=change_me
BRIDGE_PACKAGE_PATH=/absolute/path/to/jom/packages/chimpclaw-bridge

# --- Knowledge Bridge --- (used in Plan 2)
KB_URL=http://127.0.0.1:3103
KB_API_KEY=change_me
KB_CORPUS_ROOT=/srv/knowledge

# --- Cripto (secretos DB) ---
# 32 bytes hex (64 chars). Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
ENCRYPTION_KEY=change_me_64_hex_chars

# --- Workers ---
LEAD_NOTIFY_WEBHOOK_URL=
WORKERS_ENABLED=true

# --- API ---
API_BASE_URL=http://localhost:3000
API_PORT=3000

# --- Node env ---
NODE_ENV=development

# --- Dashboard ---
NUXT_PUBLIC_API_BASE_URL=http://localhost:3000/api
DASHBOARD_PORT=3001
```

## Variables clave (comunes a todos los proyectos)

| Variable | Propósito |
|---|---|
| `DATABASE_URL` | Conexión MySQL/Postgres |
| `JWT_SECRET` / `ADMIN_JWT_SECRET` | Firma de access tokens |
| `JWT_REFRESH_SECRET` / `ADMIN_JWT_REFRESH_SECRET` | Firma de refresh tokens |
| `PORT` / `API_PORT` | Puerto HTTP |
| `NODE_ENV` | `development` o `production` |
| `REDIS_URL` | Conexión Redis (BullMQ, caché) |
| `ENCRYPTION_KEY` | Cifrado de secrets en DB |

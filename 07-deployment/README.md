# Deployment

Process manager: **PM2**.

## Stack

| Herramienta | Uso |
|---|---|
| PM2 | Process manager (fork mode, 1 instancia por app) |
| `ecosystem.config.cjs` | Declaración de apps (CommonJS por `type:module` en root) |

## Estructura típica

Cada proyecto define 2-3 apps en su `ecosystem.config.cjs`:

```
module.exports = {
  apps: [
    { name: 'api',        ... },
    { name: 'dashboard',  script: '.output/server/index.mjs', ... },
    { name: 'cron-job',   autorestart: false, cron_restart: '0 * * * *', ... },
  ],
};
```

## Puertos por proyecto

| Proyecto | API | Web/Dashboard | Notas |
|---|---|---|---|
| Scarlett | 1337 | 3000 | Dashboard Nuxt nitro |
| Centurion | 4010 | 4011 | Cron cleanup en 4010 |
| SirDashboard | 4000 | 4001 | + chimpclaw runtime (isabel) |
| Jom | 3000 | 3008 | dotenvx wrapper |

## Patrones de script

- **Standard**: `script: 'src/app.js'`, `interpreter: 'node'`
- **Nuxt nitro**: `script: '.output/server/index.mjs'`
- **dotenvx wrapper**: `script: './node_modules/.bin/dotenvx'`, `args: 'run --env-file=... -- node ...'`, `interpreter: 'none'`
- **External runtime**: `script: '/path/to/external.js'`, `interpreter: 'none'`

Ver variantes en [`ecosystem-config.md`](ecosystem-config.md).

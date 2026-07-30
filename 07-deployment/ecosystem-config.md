# PM2 ecosystem config patterns

## Standard (Centurion API)

```js
module.exports = {
  apps: [
    {
      name: 'centurion-api',
      cwd: '/var/www/c21/centurion/apps/api',
      script: 'src/app.js',
      interpreter: 'node',
      env: {
        NODE_ENV: 'production',
        PORT: 4010,
      },
      max_memory_restart: '512M',
      time: true,
    },
  ],
}
```

## With log files (Scarlett)

```js
module.exports = {
  apps: [
    {
      name: 'scarlett-api',
      script: 'packages/api/src/server.js',
      cwd: '/var/www/scarlett/scarlett-hub',
      interpreter: 'node',
      exec_mode: 'fork',
      instances: 1,
      env: {
        NODE_ENV: 'production',
        PORT: 1337,
      },
      max_memory_restart: '500M',
      error_file: '/var/log/pm2/scarlett-api-error.log',
      out_file:   '/var/log/pm2/scarlett-api-out.log',
      merge_logs: true,
      time: true,
    },
    {
      name: 'scarlett-dashboard',
      script: 'packages/dashboard/.output/server/index.mjs',
      cwd: '/var/www/scarlett/scarlett-hub',
      interpreter: 'node',
      node_args: '--env-file=./.env',
      exec_mode: 'fork',
      instances: 1,
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      max_memory_restart: '700M',
      error_file: '/var/log/pm2/scarlett-dashboard-error.log',
      out_file:   '/var/log/pm2/scarlett-dashboard-out.log',
      merge_logs: true,
      time: true,
    },
  ],
}
```

## dotenvx wrapper (Jom)

```js
// Jom: API core + workers BullMQ, y el dashboard Nuxt (SSR).
// .cjs porque el root del monorepo es type:module y pm2 necesita CommonJS.
module.exports = {
  apps: [
    {
      name: 'jom-api',
      cwd: '/var/www/jom',
      script: './node_modules/.bin/dotenvx',
      args: 'run --env-file=/var/www/jom/.env -- node packages/api/src/server.js',
      interpreter: 'none',
      autorestart: true,
      max_restarts: 10,
      env: {
        NODE_ENV: 'production',
      },
    },
    {
      name: 'jom-dashboard',
      cwd: '/var/www/jom',
      script: 'packages/dashboard/.output/server/index.mjs',
      interpreter: 'node',
      autorestart: true,
      max_restarts: 10,
      env: {
        NODE_ENV: 'production',
        HOST: '127.0.0.1',
        PORT: '3008',
        NITRO_PORT: '3008',
      },
    },
  ],
}
```

## With cron app + autorestart: false (Centurion)

```js
module.exports = {
  apps: [
    {
      name: 'centurion-api',
      cwd: '/var/www/c21/centurion/apps/api',
      script: 'src/app.js',
      interpreter: 'node',
      env: { NODE_ENV: 'production', PORT: 4010 },
      max_memory_restart: '512M',
      time: true,
    },
    {
      name: 'centurion-web',
      cwd: '/var/www/c21/centurion/apps/web',
      script: '.output/server/index.mjs',
      interpreter: 'node',
      env: {
        NODE_ENV: 'production',
        PORT: 4011, HOST: '127.0.0.1',
        NITRO_PORT: 4011, NITRO_HOST: '127.0.0.1',
        NUXT_PUBLIC_API_BASE: 'https://centurion.chimp.mx/api',
      },
      max_memory_restart: '512M',
      time: true,
    },
    {
      name: 'centurion-cleanup-attachments',
      cwd: '/var/www/c21/centurion/apps/api',
      script: 'src/scripts/cleanup-chat-attachments.js',
      interpreter: 'node',
      env: { NODE_ENV: 'production' },
      autorestart: false,
      cron_restart: '0 * * * *',
      time: true,
    },
  ],
}
```

## External runtime (SirDashboard — chimpclaw)

```js
module.exports = {
  apps: [
    {
      name: 'sir-api',
      cwd: '/var/www/sir/sirdashboard/apps/api',
      script: 'src/app.js',
      interpreter: 'node',
      env: { NODE_ENV: 'production', PORT: 4000 },
      max_memory_restart: '512M',
      time: true,
    },
    {
      name: 'sir-web',
      cwd: '/var/www/sir/sirdashboard/apps/web',
      script: '.output/server/index.mjs',
      interpreter: 'node',
      env: {
        NODE_ENV: 'production',
        PORT: 4001, HOST: '127.0.0.1',
        NITRO_PORT: 4001, NITRO_HOST: '127.0.0.1',
        NUXT_PUBLIC_API_BASE: 'https://sirdashboard.chimp.mx/api',
      },
      max_memory_restart: '512M',
      time: true,
    },
    {
      // Isabel — instancia chimpclaw. Runtime externo (no se duplica acá).
      // interpreter:'none' → spawn directo; PM2 se cuelga con fork()+IPC.
      name: 'isabel',
      script: '/var/www/chimpclaw/apps/cli/src/main.js',
      interpreter: 'none',
      cwd: '/var/www/sir/sirdashboard/claw/isabel',
      env: {
        NODE_ENV: 'production',
        CHIMP_PROXY_URL: 'http://127.0.0.1:18802/v1/messages',
        PATH: '/root/.nvm/versions/node/v22.22.0/bin:' + (process.env.PATH || '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'),
      },
      autorestart: true,
      max_restarts: 10,
      min_uptime: '30s',
      max_memory_restart: '512M',
      time: true,
    },
  ],
}
```

## Resumen de patrones

| Patrón | `interpreter` | `script` | Uso |
|---|---|---|---|
| Standard Node | `node` | `src/app.js` | API Express |
| Nuxt nitro | `node` | `.output/server/index.mjs` | Dashboard SSR |
| dotenvx wrapper | `none` | `./node_modules/.bin/dotenvx` + `args` | API con env injection |
| External runtime | `none` | path absoluto | chimpclaw, runtimes externos |
| Cron one-shot | `node` | script path | `autorestart: false` + `cron_restart` |

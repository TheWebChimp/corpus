# Concurrently para 2 apps

## Patrón general

Usar `concurrently` para correr API + Frontend en paralelo desde la raíz del monorepo.

## Centurion (yarn 4.15.0)

```json
{
  "scripts": {
    "api": "yarn workspace @centurion/api dev",
    "web": "yarn workspace @centurion/web dev",
    "dev": "concurrently -n api,web -c blue,green \"yarn api\" \"yarn web\"",
    "build": "yarn workspace @centurion/web build",
    "postinstall": "yarn workspace @centurion/api prisma:generate"
  },
  "devDependencies": {
    "concurrently": "^9.1.2"
  }
}
```

## SirDashboard (yarn 1.22.22 Classic)

```json
{
  "scripts": {
    "api": "yarn workspace @sir/api dev",
    "web": "yarn workspace @sir/web dev",
    "dev": "concurrently -n api,web -c blue,green \"yarn api\" \"yarn web\"",
    "build": "yarn workspace @sir/web build"
  },
  "devDependencies": {
    "concurrently": "^9.1.2"
  }
}
```

## Flags de concurrently

| Flag | Valor | Significado |
|------|-------|-------------|
| `-n` | `api,web` | Nombres para cada proceso |
| `-c` | `blue,green` | Colores para distinguir stdout |

## Dependencia

```bash
yarn add -D concurrently
```

## Recomendación

Usar `concurrently` solo cuando tengas exactamente 2 procesos (API + Frontend). Para 3+ workspaces, migrar a Turbo.

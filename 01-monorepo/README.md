# Turbo vs Concurrently

## Turbo (Scarlett, Jom)

Usado en proyectos con 3+ workspaces. Proporciona caching inteligente, grafo de dependencias entre tasks, y soporte para tareas persistentes.

**Scarlett** — 2 workspaces (`packages/api`, `packages/dashboard`):

```json
{
  "tasks": {
    "dev": { "cache": false, "persistent": true },
    "build": { "dependsOn": ["^build"], "outputs": [".nuxt/**", ".output/**"] },
    "test": {},
    "lint": {}
  }
}
```

**Jom** — 3 workspaces (`packages/api`, `packages/chimpclaw-bridge`, `packages/dashboard`):

```json
{
  "tasks": {
    "dev": { "cache": false, "persistent": true },
    "build": { "dependsOn": ["^build"], "outputs": ["dist/**"] },
    "test": { "dependsOn": ["^build"] },
    "test:integration": { "cache": false }
  }
}
```

## Concurrently (Centurion, SirDashboard)

Usado en proyectos con 2 apps. Más simple, sin caching.

**Centurion** — yarn 4.15.0:

```json
{
  "scripts": {
    "api": "yarn workspace @centurion/api dev",
    "web": "yarn workspace @centurion/web dev",
    "dev": "concurrently -n api,web -c blue,green \"yarn api\" \"yarn web\""
  }
}
```

**SirDashboard** — yarn 1.22.22 Classic:

```json
{
  "scripts": {
    "api": "yarn workspace @sir/api dev",
    "web": "yarn workspace @sir/web dev",
    "dev": "concurrently -n api,web -c blue,green \"yarn api\" \"yarn web\""
  }
}
```

## Recomendación

| Escenario | Herramienta |
|-----------|-------------|
| 3+ workspaces, builds complejos, CI caching | Turbo |
| 2 apps, setup simple | Concurrently |
| Proyecto existente sin Turbo | Concurrently |

**Regla general:** si tienes 3 o más workspaces o necesitas caching en CI, usa Turbo. Si son solo 2 apps (API + Frontend) y quieres simplicidad, Concurrently es suficiente.

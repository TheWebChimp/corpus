# Paquetes compartidos

## Convención de nombres

```
@centurion/shared       — Centurion
@sir/shared             — SirDashboard
@scarlett/shared        — Scarlett (no existe aún)
@jom/shared             — Jom (no existe aún)
@scarlett/chimpclaw-bridge — Scarlett (tool catalog loader)
@jom/chimpclaw-bridge      — Jom (host-agent HTTP client)
```

Se referencian via yarn workspaces en el `package.json` raíz del monorepo:

```json
{
  "workspaces": [
    "packages/*",
    "apps/*"
  ]
}
```

## ¿Cuándo extraer un paquete compartido?

- Validators compartidos entre API y Web (mismos esquemas Zod)
- Constantes de negocio: roles, estados, tipos de transacción
- Funciones utilitarias puras sin dependencias de servidor/cliente

## Regla: 3+ consumidores antes de extraer (YAGNI)

No crear un paquete compartido hasta que al menos tres módulos distintos necesiten el mismo código. Hasta entonces, mantener el código duplicado o importado localmente. La extracción prematura añade overhead de tooling, versionado y despliegue que no se amortiza.

## Estructura típica

```
packages/shared/
  package.json       # name: "@project/shared", type: "module"
  index.js           # re-exporta todo
  constants/         # mapas de constantes
  validators/        # esquemas Zod
  utils/             # funciones puras
```

## package.json

```json
{
  "name": "@sir/shared",
  "version": "1.0.0",
  "type": "module",
  "main": "index.js",
  "exports": {
    ".": "./index.js",
    "./constants/*": "./constants/*.js",
    "./validators/*": "./validators/*.js",
    "./utils/*": "./utils/*.js"
  },
  "dependencies": {
    "zod": "^3.24.2"
  }
}
```

Los subpath exports permiten imports directos: `import { roles } from '@sir/shared/constants/roles'`.

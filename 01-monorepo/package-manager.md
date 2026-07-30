# Yarn Berry

## Versión moderna: Yarn 4 (Berry)

Usado en Scarlett, Jom y Centurion.

### package.json

```json
"packageManager": "yarn@4.14.1"
```

Centurion usa `yarn@4.15.0`.

### `.yarnrc.yml`

```yaml
approvedGitRepositories:
  - "**"

enableScripts: true

nodeLinker: node-modules
```

| Clave | Valor | Significado |
|-------|-------|-------------|
| `nodeLinker` | `node-modules` | Usar `node_modules` clásico (no PnP) |
| `enableScripts` | `true` | Permitir scripts de postinstall |
| `approvedGitRepositories` | `**` | Aprobar cualquier repo para plugins |

### Directorio `.yarn/`

Se incluye en el repositorio. Contiene el plugin `yarn-plugin-constraints` y el binario de yarn (opcional).

## Versión legacy: Yarn 1.x (Classic)

Usado en SirDashboard:

```json
"packageManager": "yarn@1.22.22"
```

- No requiere `.yarnrc.yml`.
- Usa `node_modules` por defecto.
- Sin soporte para `enableScripts` o PnP.

## Migración de Classic a Berry

```bash
yarn set version berry    # Cambia a la última versión de Yarn 4
yarn install              # Reinstala con nodeLinker: node-modules
```

Asegurarse de agregar `.yarnrc.yml` con `nodeLinker: node-modules` antes de instalar.

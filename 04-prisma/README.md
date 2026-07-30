# Prisma + MySQL

Los proyectos del corpus usan **Prisma** como ORM sobre **MySQL**. Existen dos variantes que comparten el mismo generador y datasource pero difieren en el adaptador de conexión y el tipo de ID.

## Configuración base

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
}
```

La variable de entorno `DATABASE_URL` se carga en tiempo de ejecución. No se declara `env("DATABASE_URL")` en el schema — se inyecta desde el entorno.

## Variantes de conexión

| Proyecto | Adaptador | Pooling | ID |
|---|---|---|---|
| Scarlett / Jom | `@prisma/adapter-mariadb` | `connection_limit=5` en URL | `String @id @default(cuid())` |
| Centurion / SirDashboard | Driver estándar (mysql2) | Ninguno | `Int @id @default(autoincrement())` |

Scarlett y Jom convierten `mysql://` → `mariadb://` en la URL (el adapter MariaDB espera ese protocolo) y agregan `connection_limit=5` para limitar el pool por debajo del default de MariaDB.

## Scripts npm

```json
{
  "scripts": {
    "db:migrate": "prisma migrate deploy",
    "db:migrate:dev": "prisma migrate dev",
    "db:push": "prisma db push",
    "db:seed": "prisma db seed",
    "db:studio": "prisma studio"
  },
  "prisma": {
    "seed": "node prisma/seed.js"
  }
}
```

| Script | Comando Prisma | Uso |
|---|---|---|
| `db:migrate` | `migrate deploy` | CI/CD, migrations aplicadas sin confirmación |
| `db:migrate:dev` | `migrate dev` | Desarrollo, crea archivos de migración |
| `db:push` | `db push` | Prototipado rápido, sin archivos de migración |
| `db:seed` | `db seed` | Ejecuta el seed manualmente |
| `db:studio` | `studio` | GUI de exploración de datos |

## Ubicación del schema

El archivo `schema.prisma` vive siempre en `prisma/schema.prisma` en la raíz del repo, tanto en monorepos (Scarlett, Centurion) como en repos individuales.

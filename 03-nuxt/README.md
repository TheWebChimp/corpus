# 03 — Nuxt 3 Dashboard

Proyectos de dashboard Nuxt 3 SPA con autenticación JWT, modo oscuro, componentes shadcn-vue y consumo de API Express.

## Stack base

| Aspecto | Decisión |
|---------|----------|
| Modo | SPA (`ssr: false`) |
| Source dir | `app/` (Scarlett, Jom) o raíz (Centurion, SirDashboard) |
| CSS | Tailwind CSS + SCSS |
| Componentes UI | shadcn-vue con prefijo `Ui` |
| Notificaciones | vue-sonner (`<ui-sonner>` o `<Toaster>`) |
| Íconos SVG | nuxt-svgo (`<icon*>`) |
| Modo oscuro | `@nuxtjs/color-mode` con `classSuffix: ''` |

## Convenciones

- Composable `useApi()` para llamadas autenticadas con auto-refresh
- Composable `useAuth()` para sesión, login, logout, roles
- Middleware de ruta global que restaura sesión desde localStorage o redirige a `/login`
- Layout `auth.vue` para páginas públicas (login, register), `default.vue` para shell autenticado
- Pinia para apps con múltiples stores (Scarlett, Jom); `useState` para apps simples (Centurion, SirDashboard)
- Plugin `$api` con interceptores `$fetch.create()` como approach recomendado (Jom)

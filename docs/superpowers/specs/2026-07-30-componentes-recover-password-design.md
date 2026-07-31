# Diseño: componentes como patrones propios + Recover Password (Scarlett → corpus)

Fecha: 2026-07-30

## Contexto

Los patrones grandes del corpus (login-page 372 líneas, auth-flow 333, auth.md 320) son bloques monolíticos. Decisión del equipo: partir las implementaciones en **componentes reutilizables como patrones propios** en `08-vue-components/` (convención datatable-x: carpeta con `.vue` real + README + registro en index.yaml), y que los patrones grandes los compongan en vez de repetir el código.

En paralelo, construir la feature de **recover password** en Scarlett (no existe hoy) como componente reusable y extraerla al corpus. Alcance aprobado: **frontend + backend completo**.

## Parte A — Descomposición del Login Page (corpus)

### Nuevos componentes (convención datatable-x)

**`08-vue-components/password-field/`** → leaf `08-02`
- `PasswordField.vue` + `README.md`
- Input con toggle mostrar/ocultar (Eye/EyeOff), basado en `ui-input` de shadcn-vue
- Props: `id`, `modelValue`, `placeholder`, `autocomplete`, `required`
- Método expuesto: `focus()` (el login lo usa para enfocar el password cuando hay usuario recurrente)
- Deps: shadcn-vue `ui-input`, lucide-vue-next

**`08-vue-components/remembered-user-card/`** → leaf `08-03`
- `RememberedUserCard.vue` + `README.md`
- Card de usuario recurrente: avatar (img o iniciales), nombre + email con ellipsis, hidden input `type="email"` con el email para autofill del browser
- Props: `user: { name?, email, avatarUrl? }`
- Presentacional puro, sin eventos
- Deps: ninguna

Cada README: dependencias, tabla de API (props/events/métodos), ejemplo de uso.

### Reescribir `03-nuxt/login-page.md`

Pasa de 372 líneas a la orquestación de la página componiendo los componentes:
- `<LoginHeader>` (inline) + `<ErrorBanner>` (inline) + `<RememberedUserCard>` (08-03) + `<PasswordField>` (08-02)
- **Queda en el patrón:** refs, `focusPassword()`, `onSubmit` con errores por status (401 / 5xx / resto), `forgetUser`, redirect, extensión multi-tenant opcional
- **Sale del patrón:** el código completo de PasswordField y RememberedUserCard → reemplazado por `import` + uso, con link a `08-02`/`08-03`
- El patrón deja de ser autosuficiente: asume que leés los componentes referenciados

## Parte B — Recover Password en Scarlett + corpus

### Backend (Scarlett API — `packages/api`)

**`POST /auth/forgot-password`** — body `{ email }` (zod, `authLimiter`)
1. Buscar `Identity` por email
2. Si existe → JWT `{ identityId, type: 'password-reset' }` con `config.jwt.secret`, **exp 15 min** (stateless, igual que accept-invite)
3. Enviar email vía `emailService.send()` (Mandrill, ya existe) con link `${frontendUrl}/password-change?token=...`
4. **Siempre `{ ok: true }`** (anti-enumeración)

**`POST /auth/reset-password`** — body `{ token, password }` (password min 8, zod, `authLimiter`)
1. Verificar JWT + `type === 'password-reset'`
2. `bcrypt.hash(password, 10)` → update `Identity.passwordHash`
3. `{ ok: true }`

Nuevo config `frontendUrl` (env var, fallback localhost) para el link del email.

### Frontend (Scarlett dashboard — `packages/dashboard`)

**`components/auth/RecoverPassword.vue`** — reusable, máquina de 2 estados:
- `request`: form de email → submit → pantalla *"Si existe una cuenta, te mandamos un magic link"* (no filtra)
- `change`: nueva password + confirmación (usa `PasswordField` 08-02) → submit con token → éxito → link a login
- Props: `requestEndpoint` / `changeEndpoint` (defaults `/api/proxy/auth/forgot-password`, `/api/proxy/auth/reset-password`), `token` opcional
- Usa `useApi()`, `$t()` i18n (nuevas keys en es/en)

**Páginas** (layout `auth`):
- `pages/forgot-password.vue` → `<RecoverPassword mode="request" />`
- `pages/password-change.vue` → `<RecoverPassword mode="change" :token="route.query.token" />` (destino del magic link)

**`pages/login.vue`:** link "¿Olvidaste tu contraseña?" → `/forgot-password`

Tras el cambio exitoso: redirect a login (el usuario no queda logueado).

### Extracción al corpus

- **`08-vue-components/recover-password/`** → `RecoverPassword.vue` + README → leaf **08-04**
- **`02-express-api/password-recovery.md`** → patrón backend con el código real (forgot + reset, JWT 15min, anti-enumeración, email) → leaf **02-29**

## Proceso

1. Implementar la Parte B en Scarlett (working tree del monorepo, **sin commit/push** — repo con trabajo activo)
2. Implementar la Parte A en el corpus (componentes + rewrite login-page)
3. Extraer patrones de la Parte B al corpus
4. Commit + push al corpus (deploy automático del sitio)

## Verificación

- `yarn build` del sitio (estadísticas: 64 → 68 patrones)
- Smoke test local de las nuevas páginas de patrón
- En Scarlett: typecheck/lint del dashboard si el repo lo define

# RecoverPassword

Componente de recuperación de contraseña con máquina de 2 estados (`request` / `change`), diseñado para usarse desde dos rutas: la página de "olvidé mi contraseña" (state `request`) y la página a la que llega el magic link (state `change`, con el `token` del query param). El estado `request` siempre muestra "Si existe una cuenta con ese email…" después de submit (anti-enumeración).

## Dependencias

Requiere componentes base shadcn-vue (`ui-input`, `ui-label`, `ui-button`) y el composable `useApi()` (wrapper de `$fetch` con prefix `/api/proxy`). Usa [08-02 — PasswordField](../password-field/README.md): copiar `PasswordField.vue` a la misma carpeta.

## Instalación

Copiar `RecoverPassword.vue` a `components/auth/RecoverPassword.vue` junto con `PasswordField.vue` (de 08-02).

## API

### Props

| Prop | Tipo | Default | Descripción |
|------|------|---------|-------------|
| `mode` | `String` | `'request'` | `'request'` (pedir link) o `'change'` (cambiar contraseña) |
| `requestEndpoint` | `String` | `'/api/proxy/auth/forgot-password'` | Endpoint que dispara el email |
| `changeEndpoint` | `String` | `'/api/proxy/auth/reset-password'` | Endpoint que valida el token y cambia el password |
| `token` | `String` | `''` | Token del magic link (solo `mode="change"`) |

## Uso

```vue
<!-- pages/forgot-password.vue -->
<template>
	<RecoverPassword mode="request" />
</template>

<script setup>
	import RecoverPassword from '~/components/auth/RecoverPassword.vue'
	definePageMeta({ layout: 'auth' })
	const { t } = useI18n()
	useHead({ title: () => `${ t('recover.title') } | ${ t('app.name') }` })
</script>
```

```vue
<!-- pages/password-change.vue (destino del magic link) -->
<template>
	<RecoverPassword mode="change" :token="token" />
</template>

<script setup>
	import RecoverPassword from '~/components/auth/RecoverPassword.vue'
	definePageMeta({ layout: 'auth' })
	const route = useRoute()
	const token = typeof route.query.token === 'string' ? route.query.token : ''
	const { t } = useI18n()
	useHead({ title: () => `${ t('recover.changeTitle') } | ${ t('app.name') }` })
</script>
```

El link "¿Olvidaste tu contraseña?" en el login navega a `/forgot-password`:

```vue
<button type="button" class="login-mode-toggle" @click="router.push('/forgot-password')">
	{{ $t('recover.forgotPassword') }}
</button>
```

## i18n

Keys necesarias (es/en): `recover.title`, `recover.changeTitle`, `recover.subtitle`, `recover.forgotPassword`, `recover.submitRequest`, `recover.sent`, `recover.newPassword`, `recover.confirmPassword`, `recover.mismatch`, `recover.submitChange`, `recover.success`, `recover.requestError`, `recover.changeError`. Reusa `auth.email`, `auth.goToLogin` y `common.loading`.

## Notas

- **No auto-login** después de cambiar la contraseña: se redirige al login (el usuario recién cambió su secreto, no se asume sesión).
- En `mode="change"` el submit queda deshabilitado hasta que ambas contraseñas coincidan y no estén vacías.
- El backend correspondiente está en [02-29 — Password Recovery](../../02-express-api/password-recovery.md): JWT stateless 15min, anti-enumeración (`{ ok: true }` siempre), email transaccional.

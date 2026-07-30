# Layouts y Pages

## app.vue

Punto de entrada que envuelve layout + page + sonner toaster.

### Jom

```vue
<template>
  <div>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <ui-sonner class="pointer-events-auto" position="top-right" />
  </div>
</template>
```

### Scarlett

```vue
<template>
  <nuxt-layout>
    <nuxt-page :transition="{ name: 'fade', mode: 'out-in' }" />
  </nuxt-layout>
  <Teleport to="body">
    <ui-sonner position="top-right" />
  </Teleport>
</template>

<style lang="sass">
.fade-enter-active, .fade-leave-active
  transition: opacity 0.2s ease
.fade-enter-from, .fade-leave-to
  opacity: 0
</style>
```

### Centurion

```vue
<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <Toaster
    position="top-right"
    :rich-colors="true"
    :theme="colorMode.preference === 'dark' ? 'dark' : 'light'"
  />
</template>

<script setup>
import { Toaster } from 'vue-sonner'
const colorMode = useColorMode()
</script>
```

### SirDashboard

```vue
<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
```

## Layouts

### `layouts/auth.vue`

Para páginas públicas: login, register, recuperación de contraseña. Sin sidebar ni navegación interna. Comúnmente solo muestra el contenido centrado.

### `layouts/default.vue`

Shell autenticado: sidebar con navegación, header con usuario y notificaciones, slot para `<NuxtPage>`. Todos los proyectos siguen esta estructura.

## Middleware de ruta

### Auth global (Centurion, SirDashboard)

```js
// middleware/auth.global.js — Centurion
export default defineNuxtRouteMiddleware((to) => {
  if (import.meta.server) return
  if (to.path === '/login') return

  const token = useState('auth-token')
  const user = useState('auth-user')

  if (!user.value) {
    const storedToken = localStorage.getItem('auth-token')
    const storedUser = localStorage.getItem('auth-user')
    if (storedToken && storedUser) {
      token.value = storedToken
      try { user.value = JSON.parse(storedUser) } catch {}
    }
  }

  if (!user.value) {
    return navigateTo('/login')
  }
})
```

### Auth middleware específico (Scarlett)

```js
// middleware/auth.js — Scarlett
export default defineNuxtRouteMiddleware(async (to) => {
  const authStore = useAuthStore()
  authStore.hydrate()

  if (authStore.isAuthenticated && authStore.isAccessTokenExpired) {
    const refreshed = await authStore.refresh()
    if (!refreshed) return navigateTo('/login')
  }

  if (!authStore.isAuthenticated) {
    return navigateTo('/login')
  }
})
```

## Estructura general de páginas

```
pages/
  login.vue
  register.vue
  index.vue           — dashboard principal (protegido)
  users.vue           — CRUD usuarios (protegido)
  settings.vue        — configuración (protegido)
```

Las páginas públicas usan `definePageMeta({ layout: 'auth' })`, las protegidas usan el layout `default` por defecto y el middleware global se encarga del redirect si no hay sesión.

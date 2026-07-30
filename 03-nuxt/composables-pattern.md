# Composables

## useApi()

Expone `apiFetch()` o métodos HTTP individuales para requests autenticados con auto-refresh.

### Patrón apiFetch único (Centurion, SirDashboard)

```js
// composables/use-api.js — Centurion
export function useApi() {
  const config = useRuntimeConfig()
  const auth = useAuth()
  const router = useRouter()

  async function apiFetch(path, options = {}) {
    if (import.meta.server) return null

    const headers = { ...options.headers }
    if (auth.token.value) {
      headers.Authorization = `Bearer ${auth.token.value}`
    }

    try {
      return await $fetch(`${config.public.apiBase}${path}`, {
        ...options, headers,
      })
    } catch (err) {
      if (err?.response?.status === 401) {
        const refreshed = await auth.refresh()
        if (refreshed) {
          return await $fetch(`${config.public.apiBase}${path}`, {
            ...options,
            headers: { ...options.headers, Authorization: `Bearer ${auth.token.value}` },
          })
        }
        auth.logout()
        router.push('/login')
      }
      throw err
    }
  }

  return { apiFetch }
}
```

### Patrón get/post/put/patch/del (Scarlett)

```js
// composables/useApi.js — Scarlett
export function useApi() {
  const authStore = useAuthStore();

  async function apiFetch(path, options = {}) {
    const headers = { ...options.headers };
    if (authStore.accessToken) {
      headers['Authorization'] = `Bearer ${authStore.accessToken}`;
    }
    try {
      return await $fetch(`/api/proxy${path}`, { ...options, headers });
    } catch (error) {
      if (error.statusCode === 401) {
        // refresh con dedup…
        const refreshed = await refreshPromise;
        if (refreshed) {
          headers['Authorization'] = `Bearer ${authStore.accessToken}`;
          return await $fetch(`/api/proxy${path}`, { ...options, headers });
        }
        authStore.logout();
        navigateTo('/login');
      }
      throw error;
    }
  }

  return {
    get: (path, options) => apiFetch(path, { method: 'GET', ...options }),
    post: (path, body, options) => apiFetch(path, { method: 'POST', body, ...options }),
    put: (path, body, options) => apiFetch(path, { method: 'PUT', body, ...options }),
    patch: (path, body, options) => apiFetch(path, { method: 'PATCH', body, ...options }),
    del: (path, options) => apiFetch(path, { method: 'DELETE', ...options }),
  };
}
```

## useAuth()

Expone estado de sesión y métodos de autenticación. Puede basarse en Pinia store o `useState`.

### Con Pinia (Scarlett)

```js
// composables/useAuth.js — Scarlett
export function useAuth() {
  const store = useAuthStore();

  return {
    user: computed(() => store.user),
    isAuthenticated: computed(() => store.isAuthenticated),
    isAdmin: computed(() => store.isAdmin),
    role: computed(() => store.role),
    login: store.login,
    logout: store.logout,
  };
}
```

### Con useState (Centurion, SirDashboard)

```js
// composables/use-auth.js — Centurion
export function useAuth() {
  const config = useRuntimeConfig()
  const token = useState('auth-token', () => {/* init from localStorage */})
  const refreshToken = useState('auth-refresh-token', () => {/* init from localStorage */})
  const user = useState('auth-user', () => {/* init from localStorage */})

  function persist() { /* write to localStorage */ }

  async function login(email, password) {
    const res = await $fetch(`${config.public.apiBase}/auth/login`, {
      method: 'POST', body: { email, password },
    })
    token.value = res.accessToken
    refreshToken.value = res.refreshToken
    user.value = res.user
    persist()
    return res
  }

  function logout() {
    token.value = null
    refreshToken.value = null
    user.value = null
    persist()
  }

  function hasRole(...roles) {
    return user.value && roles.includes(user.value.role)
  }

  return { token, refreshToken, user, login, logout, hasRole }
}
```

## Separación lib/ vs composables/

### Regla

- **`lib/`**: funciones puras, sin Vue reactivity, sin Nuxt, sin fetch.
- **`composables/`**: wrappers con estado reactivo que usan `useState`, `ref`, `computed`, `useApi`, etc.

### lib/ — lógica pura, testeable sin Vue

```js
// lib/home-filters.js
import { dueDateDayIndex, dayIndexFromKey } from '../utils/date.js';

export function isOverdue(task, today) {
  const dueIndex = dueDateDayIndex(task.dueDate);
  if (dueIndex === null) return false;
  return dueIndex < dayIndexFromKey(today);
}

export function isDueSoon(task, today) {
  const diff = dueIndex - dayIndexFromKey(today);
  return diff >= 0 && diff <= 3;
}

export function filterByDue(tasks, bucket, today) { ... }
```

Sin imports de Vue, sin `ref()`, sin `computed()`. `today` se recibe como parámetro — los tests no dependen del día real.

### composables/ — envuelven lib con estado reactivo

```js
// composables/useHomeFilters.js
import { isOverdue, isDueSoon, filterByDue } from '../lib/home-filters.js';

export function useHomeFilters() {
  const tasks = ref([]);
  const today = ref('');

  const overdueTasks = computed(() => tasks.value.filter((t) => isOverdue(t, today.value)));
  const dueSoonTasks = computed(() => tasks.value.filter((t) => isDueSoon(t, today.value)));

  function applyBucketFilter(bucket) {
    return filterByDue(tasks.value, bucket, today.value);
  }

  return { tasks, today, overdueTasks, dueSoonTasks, applyBucketFilter };
}
```

### Por qué

- **Testeabilidad**: `lib/` se testea con `node --test` o Vitest sin montar Vue. 27 módulos en lib/ con tests unitarios puros.
- **Separación de concerns**: la lógica de filtrado no sabe qué es un `ref` ni cómo se llama la API.
- **Composición**: un composable puede usar múltiples funciones de lib/ y combinarlas reactivamente.
- **Reutilización sin Vue**: si otro consumidor (WebSocket, service worker) necesita la misma lógica, importa desde lib/.

### Estructura del proyecto

```
app/
  lib/          27 módulos (home-filters, reactions, tiptap-content, etc.)
    home-filters.js
    home-filters.test.js
  composables/  30 módulos
    useHomeFilters.js
    useTasks.js
    useScarlett.js
```

Las funciones de lib/ son puras y exportan funciones. Los composables son factories que retornan objetos con estado reactivo.

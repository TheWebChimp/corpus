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

# Auth Flow con Auto-Refresh

## Enfoque plugin: Jom

El plugin `api.client.js` crea un `$fetch` con interceptores que agregan el token Bearer automáticamente y manejan refresh en `onResponseError`.

> **Advertencia:** Este enfoque tiene un problema de race condition. Si múltiples requests fallan con 401 simultáneamente, el interceptor no deduplica los refrescos. Ver "Buena práctica" abajo para la solución.

### `plugins/api.client.js`

```js
import { useAdminStore } from '~/stores/admin';

export default defineNuxtPlugin((nuxtApp) => {
  const config = useRuntimeConfig();
  const baseURL = config.public.apiBaseUrl;

  const api = $fetch.create({
    baseURL,
    async onRequest({ options }) {
      const store = useAdminStore();
      if (store.accessToken) {
        options.headers = new Headers(options.headers || {});
        options.headers.set('Authorization', `Bearer ${store.accessToken}`);
      }
    },
    async onResponseError({ request, options, response }) {
      const store = useAdminStore();
      const status = response?.status;
      const isAuthEndpoint = String(request).includes('/auth/');
      if (isAuthEndpoint) return;

      if (status === 403) {
        store.logout();
        await navigateTo('/login');
        return;
      }

      if (status !== 401 || options._retried === true) return;

      if (!store.refreshToken) {
        store.logout();
        await navigateTo('/login');
        return;
      }

      try {
        const refreshed = await $fetch('/auth/refresh', {
          baseURL,
          method: 'POST',
          body: { refreshToken: store.refreshToken },
        });
        store.applyTokens({
          accessToken: refreshed.accessToken,
          refreshToken: refreshed.refreshToken,
        });
        options._retried = true;
        options.headers = new Headers(options.headers || {});
        options.headers.set('Authorization', `Bearer ${refreshed.accessToken}`);
        response._data = await $fetch(request, options);
      } catch {
        store.logout();
        await navigateTo('/login');
      }
    },
  });

  return { provide: { api } };
});
```

### `plugins/auth-bootstrap.client.js`

Este plugin se ejecuta al inicio para refrescar el token si la sesión persiste en localStorage:

```js
import { useAdminStore } from '~/stores/admin';

export default defineNuxtPlugin(async () => {
  const store = useAdminStore();
  if (!store.accessToken || !store.refreshToken) return;

  const config = useRuntimeConfig();
  const baseURL = config.public.apiBaseUrl;

  try {
    const refreshed = await $fetch('/auth/refresh', {
      baseURL,
      method: 'POST',
      body: { refreshToken: store.refreshToken },
    });
    store.applyTokens({
      accessToken: refreshed.accessToken,
      refreshToken: refreshed.refreshToken,
    });
  } catch (err) {
    const status = err?.response?.status ?? err?.status;
    if (status === 401 || status === 403) {
      store.logout();
      await navigateTo('/login');
    }
  }
});
```

## Enfoque alternativo: Composable useApi()

### Centurion / SirDashboard

Usan `useApi()` que envuelve `$fetch` y maneja 401 con retry manual y redirect:

```js
// composables/use-api.js — patrón Centurion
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

### Scarlett

Scarlett usa `useApi()` con deduplicación manual de refresh vía `refreshPromise` global:

```js
// composables/useApi.js — patrón Scarlett
let refreshPromise = null;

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
        if (!refreshPromise) {
          refreshPromise = authStore.refresh().finally(() => {
            refreshPromise = null;
          });
        }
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

## Buena práctica: Token Manager con validación client-side

Scarlett implementa un `useTokenManager` que previene el problema de "refresh te saca" al validar expiración antes de llamar al servidor.

### `composables/useTokenManager.js`

```js
export function isJwtExpired(token) {
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    // 30s de margen para evitar race conditions con tokens a punto de expirar
    return payload.exp * 1000 < Date.now() + 30_000;
  } catch {
    return true;
  }
}

export function useTokenManager(storageKey) {
  function hydrate() {
    if (import.meta.server) return null;
    try {
      const stored = localStorage.getItem(storageKey);
      if (!stored) return null;
      const data = JSON.parse(stored);

      // Solo destruye sesión si AMBOS tokens están expirados.
      // Si el access token expiró pero el refresh sigue vigente,
      // el interceptor 401 hará refresh automático.
      if (isJwtExpired(data.accessToken) && isJwtExpired(data.refreshToken)) {
        localStorage.removeItem(storageKey);
        return null;
      }
      return data;
    } catch {
      localStorage.removeItem(storageKey);
      return null;
    }
  }

  function persist(data) {
    localStorage.setItem(storageKey, JSON.stringify(data));
  }

  function clear() {
    localStorage.removeItem(storageKey);
  }

  async function attemptRefresh(refreshToken, endpoint) {
    return await $fetch(endpoint, {
      method: 'POST',
      body: { refreshToken },
    });
  }

  return { hydrate, persist, clear, attemptRefresh };
}
```

### Por qué previene "refresh te saca"

El problema en Jom: el `auth-bootstrap.client.js` intenta refresh en cada page load. Si el refresh token expiró (o hay un error transitorio), el catch hace `store.logout()` inmediato — el usuario se queda fuera sin opción de re-login.

En Scarlett, `hydrate()` pregunta "¿sirve al menos uno de los dos tokens?":
- **Access token expirado + refresh vigente** → sesión se restaura → el interceptor 401 hará refresh → flujo normal
- **Refresh expirado + access vigente** → sesión se restaura → el usuario sigue operando hasta que el access token expire
- **Ambos expirados** → sesión destruida → redirect a login
- **Tokens válidos** → sesión normal sin llamada al servidor

### `useApi()` con dedup de refrescos concurrentes

Otro problema de Jom: si dos requests fallan con 401 simultáneamente, ambos entran al bloque de refresh. El primero refresca ok, el segundo usa el refresh token anterior que ahora puede fallar. Scarlett lo resuelve con un promise compartido:

```js
let refreshPromise = null;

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
        // Promise compartido: todas las calls 401 esperan el MISMO refresh
        if (!refreshPromise) {
          refreshPromise = authStore.refresh().finally(() => {
            refreshPromise = null;
          });
        }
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
  // get, post, put, patch, del...
}
```

### Reglas de oro

1. **Validar expiración client-side antes de cualquier refresh** — no llames al server si sabés que el token ya expiró. El JWT payload tiene `exp`, decodificalo con `atob()`.

2. **Nunca destruir sesión si solo el access token expiró** — el refresh token existe exactamente para renovar el access token. Si el refresh es válido, la sesión sigue viva.

3. **Deduplicar refrescos concurrentes con un promise compartido** — sin esto, N requests 401 simultáneos generan N calls de refresh. La primera puede funcionar, las otras N-1 fallan y causan logouts espurios.

4. **Margen de seguridad en expiración** — usa 30s de margen (`Date.now() + 30000`) para evitar race conditions donde un token parece válido pero expira antes de que el server lo procese.

5. **El bootstrap de página debe restaurar antes de refrescar** — primero hidrata la sesión desde localStorage, solo si hay tokens restáuralos. Si están ambos expirados, ni intentes refresh.

## Flujo completo

1. Usuario hace login → servidor devuelve `accessToken` + `refreshToken`
2. Tokens se persisten via `tokenManager.persist()` (localStorage + store)
3. Page load: `tokenManager.hydrate()` chequea expiración client-side
   - Si algún token es válido → restaura sesión sin llamar al server
   - Si ambos expirados → limpia y redirige a login
4. Cada request autenticado lleva `Authorization: Bearer <token>`
5. Si el servidor responde 401:
   - Se intenta refresh con dedup (promise compartido entre requests simultáneas)
   - Si el refresh falla → se chequea expiración del refresh token
   - Si el refresh token está expirado → `logout()` → redirect a `/login`
   - Si el refresh funciona → se re-ejecuta la request original con el nuevo token

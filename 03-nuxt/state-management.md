# State Management: Pinia vs useState

## Pinia (Scarlett, Jom)

Usado en proyectos con múltiples stores (auth, admin, workspaces, etc.) y lógica de estado compleja.

### Jom — store Pinia con persistencia manual

```js
// stores/admin.js — JoM
import { defineStore } from 'pinia';

const STORAGE_KEY = 'jom.admin';

function readPersisted() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writePersisted(state) {
  if (typeof localStorage === 'undefined') return;
  if (!state.accessToken) {
    localStorage.removeItem(STORAGE_KEY);
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    accessToken: state.accessToken,
    refreshToken: state.refreshToken,
    admin: state.admin,
  }));
}

export const useAdminStore = defineStore('admin', {
  state: () => {
    const persisted = readPersisted();
    return {
      admin: persisted?.admin ?? null,
      accessToken: persisted?.accessToken ?? null,
      refreshToken: persisted?.refreshToken ?? null,
    };
  },
  getters: {
    isAuthenticated: (state) => Boolean(state.accessToken),
  },
  actions: {
    applyTokens({ accessToken, refreshToken, admin }) {
      this.accessToken = accessToken ?? null;
      this.refreshToken = refreshToken ?? null;
      if (admin !== undefined) this.admin = admin;
      writePersisted(this.$state);
    },
    logout() {
      this.admin = null;
      this.accessToken = null;
      this.refreshToken = null;
      writePersisted(this.$state);
    },
  },
});
```

### Scarlett — store completa con refresh, JWT check y workspaces

```js
// stores/auth.js — Scarlett
import { defineStore } from 'pinia';
import { isJwtExpired, useTokenManager } from '~/composables/useTokenManager';

const tokenManager = useTokenManager('auth');

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    tenant: null,
    accessToken: null,
    refreshToken: null,
    workspaces: [],
    isSuperAdmin: false,
  }),
  getters: {
    isAuthenticated: (state) => !!state.accessToken,
    isAccessTokenExpired: (state) => isJwtExpired(state.accessToken),
    isAdmin: (state) => state.user?.role === 'ADMIN',
    role: (state) => state.user?.role,
  },
  actions: {
    async login(email, password) { /* fetch, set state, persist */ },
    async refresh() { /* refresh token with dedup + persist */ },
    logout() { /* clear state + persist + redirect */ },
    hydrate() { /* restore from localStorage via tokenManager */ },
  },
});
```

## useState (Centurion, SirDashboard)

Usado en proyectos más simples sin dependencia externa. El estado se maneja con `useState` de Nuxt y se persiste manualmente a `localStorage`.

### Centurion — auth con useState

```js
// composables/use-auth.js — Centurion
export function useAuth() {
  const config = useRuntimeConfig()
  const token = useState('auth-token', () => {
    if (import.meta.client) return localStorage.getItem('auth-token') || null
    return null
  })
  const refreshToken = useState('auth-refresh-token', () => {
    if (import.meta.client) return localStorage.getItem('auth-refresh-token') || null
    return null
  })
  const user = useState('auth-user', () => {
    if (import.meta.client) {
      try { return JSON.parse(localStorage.getItem('auth-user')) } catch { return null }
    }
    return null
  })

  function persist() {
    if (!import.meta.client) return
    if (token.value) localStorage.setItem('auth-token', token.value)
    else localStorage.removeItem('auth-token')
    if (refreshToken.value) localStorage.setItem('auth-refresh-token', refreshToken.value)
    else localStorage.removeItem('auth-refresh-token')
    if (user.value) localStorage.setItem('auth-user', JSON.stringify(user.value))
    else localStorage.removeItem('auth-user')
  }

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

  return { token, refreshToken, user, login, logout }
}
```

## Recomendación

| Criterio | Pinia | useState |
|----------|-------|----------|
| Complejidad | 2+ stores, estado cross-cutting | 1 store, estado simple |
| Dependencias | `@pinia/nuxt` | Ninguna |
| DevTools | Pinia DevTools | Ninguna |
| SSR | Compatible | Compatible |
| Threshold | Cruzar 2 stores → Pinia | Menos de 2 stores → useState |

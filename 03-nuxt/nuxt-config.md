# Nuxt Config

## Módulos comunes

| Módulo | Uso |
|--------|-----|
| `@nuxtjs/color-mode` | Modo oscuro vía clase CSS |
| `shadcn-nuxt` | Componentes shadcn-vue |
| `@pinia/nuxt` | Store Pinia (Scarlett, Jom) |
| `@nuxtjs/tailwindcss` | Tailwind (Scarlett, Jom) |
| `@nuxtjs/i18n` | i18n (solo Scarlett) |
| `@nuxtjs/google-fonts` | Google Fonts (Scarlett, Jom) |
| `nuxt-svgo` | Íconos SVG como componentes |

## Ejemplo: Jom

```js
// packages/dashboard/nuxt.config.js — JoM
export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  srcDir: 'app/',
  modules: [
    '@nuxtjs/tailwindcss',
    '@nuxtjs/color-mode',
    '@nuxtjs/google-fonts',
    '@pinia/nuxt',
    'shadcn-nuxt',
    'nuxt-svgo',
  ],
  svgo: {
    autoImportPath: '~/assets/icons/',
    componentPrefix: 'Icon',
    defaultImport: 'component',
  },
  css: ['vue-sonner/style.css', '~/assets/css/tailwind.css'],
  colorMode: {
    classSuffix: '',
    preference: 'light',
    fallback: 'light',
  },
  shadcn: {
    prefix: 'Ui',
    componentDir: './app/components/ui',
  },
  runtimeConfig: {
    public: {
      apiBaseUrl: process.env.NUXT_PUBLIC_API_BASE_URL || 'http://localhost:3000/api',
    },
  },
})
```

## Ejemplo: Centurion

```js
// apps/web/nuxt.config.js — Centurion
export default defineNuxtConfig({
  compatibilityDate: '2025-05-01',
  future: { compatibilityVersion: 4 },
  devtools: { enabled: true },
  ssr: false,
  modules: ['@nuxtjs/color-mode', 'shadcn-nuxt', 'nuxt-svgo'],
  runtimeConfig: {
    public: {
      apiBase: 'http://localhost:1337/api',
    },
  },
  colorMode: {
    classSuffix: '',
    preference: 'light',
    fallback: 'light',
  },
  shadcn: {
    prefix: 'Ui',
    componentDir: './components/ui',
  },
})
```

## Configuraciones clave

### `colorMode.classSuffix: ''`
Todos los proyectos usan `classSuffix: ''` para que la clase de modo oscuro sea `dark` directamente en `<html>`, no `dark-mode`.

### `shadcn.prefix: 'Ui'`
Tres de cuatro proyectos usan `prefix: 'Ui'` que produce componentes como `<UiButton>`, `<UiInput>`, `<ui-sonner>`. SirDashboard usa `prefix: ''` — no recomendado porque `Button.vue` → `<Button>` colisiona con convenciones de HTML/SVG.

### `runtimeConfig.public.apiBase`
Variable de entorno para la URL base de la API Express. Nombres varían: `apiBaseUrl` (Jom), `apiBase` (Centurion, SirDashboard), `apiBaseUrl` con proxy `/api/proxy` (Scarlett).

## Ejemplo: Scarlett

Scarlett agrega i18n, SCSS, y un setup más completo:

```js
// packages/dashboard/nuxt.config.js — Scarlett
export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  future: { compatibilityVersion: 4 },
  ssr: false,
  modules: [
    '@nuxtjs/tailwindcss',
    '@nuxtjs/i18n',
    '@nuxtjs/color-mode',
    '@pinia/nuxt',
    'shadcn-nuxt',
    '@nuxtjs/google-fonts',
    'nuxt-svgo',
  ],
  shadcn: {
    prefix: 'Ui',
    componentDir: './app/components/ui',
  },
  css: ['vue-sonner/style.css', '~/assets/scss/main.scss'],
  colorMode: {
    classSuffix: '',
    preference: 'light',
    fallback: 'light',
  },
  i18n: {
    locales: [
      { code: 'en', name: 'English' },
      { code: 'es', name: 'Español' },
    ],
    defaultLocale: 'en',
    strategy: 'no_prefix',
    detectBrowserLanguage: false,
    vueI18n: './i18n.config.js',
  },
  runtimeConfig: {
    apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:1337',
  },
  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          api: 'modern-compiler',
        },
      },
    },
  },
})
```

### i18n config (`i18n.config.js`)
```js
export default defineI18nConfig(() => ({
  legacy: false,
  locale: 'en',
  messages: {
    en: { welcome: 'Welcome' },
    es: { bienvenido: 'Bienvenido' },
  },
}))
```

### Configuraciones adicionales

| Feature | Scarlett |
|---------|----------|
| **i18n** | `@nuxtjs/i18n` con `no_prefix`, en/es, sin detección de browser |
| **SCSS** | `main.scss` en assets, Vite `modern-compiler` API |
| **runtimeConfig** | `apiBaseUrl` directo (no `public.apiBaseUrl`) — solo server-side |
| **Components dir** | Múltiples directorios: `layout`, `admin`, `calendar`, `ui`, `schema`, `crud` |
| **Google Fonts** | `Inter` (400-700) + `Libre Caslon Display` |

### Component dirs anidados

Scarlett configura múltiples directorios de componentes con `pathPrefix: false` y `ignore` para evitar auto-import de los que se importan manualmente:

```js
components: {
  dirs: [
    {
      path: '~/components',
      pathPrefix: false,
      ignore: ['ui/**', 'layout/**', 'admin/**', 'calendar/**', 'schema/**', 'crud/**'],
    },
    { path: '~/components/layout', pathPrefix: false },
    { path: '~/components/admin', pathPrefix: false },
    { path: '~/components/ui', pathPrefix: false },
    { path: '~/components/schema', pathPrefix: false },
    { path: '~/components/crud', pathPrefix: false },
  ],
},
```

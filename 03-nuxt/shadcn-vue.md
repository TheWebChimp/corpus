# shadcn-vue

## Prefijo `Ui`

Tres de cuatro proyectos usan `prefix: 'Ui'`:

| Proyecto | prefix | componentDir | Archivo config |
|----------|--------|-------------|----------------|
| Scarlett | `Ui` | `./app/components/ui` | `nuxt.config.js:28` |
| Jom | `Ui` | `./app/components/ui` | `nuxt.config.js:32` |
| Centurion | `Ui` | `./components/ui` | `nuxt.config.js:83` |
| SirDashboard | `''` | `./components/ui` | `nuxt.config.js:57` |

El prefijo genera componentes como `UiButton`, `UiInput`, `UiCard`, y en kebab-case `ui-sonner`, `ui-button`, etc.

### Por qué usar prefijo

SirDashboard usa `prefix: ''` — esto produce etiquetas HTML como `<Button>`, `<Input>`, `<Card>` que colisionan con elementos HTML nativos o componentes SVG. Tres de cuatro proyectos convergieron a `prefix: 'Ui'` por esta razón.

## Configuración recomendada

```js
// nuxt.config.js
shadcn: {
  prefix: 'Ui',
  componentDir: './app/components/ui',
}
```

`componentDir` varía según la estructura: los proyectos con `srcDir: 'app/'` usan `./app/components/ui`; los que tienen source en raíz usan `./components/ui`.

## vue-sonner

El toaster de notificaciones se coloca en `app.vue`, fuera de `<NuxtLayout>` para que sea global a la app:

```vue
<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <ui-sonner position="top-right" rich-colors />
</template>
```

| Proyecto | Componente | Position | Extra |
|----------|-----------|----------|-------|
| Scarlett | `<ui-sonner>` teleport a body | top-right | — |
| Jom | `<ui-sonner>` | top-right | `pointer-events-auto` |
| Centurion | `<Toaster>` importado de vue-sonner | top-right | theme según colorMode |
| SirDashboard | No usa toaster | — | — |

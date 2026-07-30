# Corpus UI — Sidebar component design

## Context

Se necesita empaquetar componentes Nuxt (Vue + Tailwind + shadcn-vue) para compartirlos entre los proyectos del stack (Scarlett, Jom, Centurion, SirDashboard) y proyectos nuevos. El delivery mechanism es un CLI estilo shadcn/ui que copia el componente al proyecto destino.

## Approach

**CLI-style** — `npx corpus-ui add sidebar` descarga el componente en el proyecto como *tu código*, editable. Sin overhead de versionado, sin bundling, sin breaking versions.

## Component architecture

### File structure generada por `add sidebar`

```
components/layout/
  AppSidebar.vue           # Componente principal
  AppSidebarItem.vue        # Item individual
  AppSidebarUser.vue        # Sección de usuario abajo
composables/
  useSidebarCollapse.ts     # Estado colapso + localStorage persist
  useSidebarNav.ts          # Navegación (items, secciones, badges, roles)
  useSidebarUser.ts         # Usuario (opt-in)
  useSidebarBranding.ts     # Logo/branding tenant (opt-in)
```

### Template structure

```vue
<template>
  <aside class="app-sidebar" :class="{ collapsed }">
    <!-- Brand slot — opt-in via useSidebarBranding -->
    <div v-if="brand" class="sidebar-top">
      <slot name="brand">
        <nuxt-link to="/" class="sidebar-brand">
          <component :is="brand.icon" v-if="collapsed" />
          <component :is="brand.logo" v-else />
          <ui-badge v-if="brand.badge" variant="secondary">{{ brand.badge }}</ui-badge>
        </nuxt-link>
      </slot>
    </div>

    <!-- Nav slot — default renderiza sections + items -->
    <nav class="sidebar-nav">
      <slot>
        <template v-for="section in nav.sections">
          <AppSidebarSection v-if="section.label" :label="section.label" />
          <AppSidebarItem
            v-for="item in section.items"
            :key="item.key"
            :item="item"
            :collapsed="collapsed"
            :active="nav.isActive(item.to)"
          />
        </template>
      </slot>
    </nav>

    <!-- Bottom slot — collapse toggle + user -->
    <div class="sidebar-bottom">
      <slot name="bottom">
        <ui-separator />
        <button class="nav-item" @click="collapse.toggle()">
          <chevrons-right v-if="collapsed" :size="20" />
          <chevrons-left v-else :size="20" />
          <span v-if="!collapsed">Colapsar</span>
        </button>
        <AppSidebarUser v-if="user" :user="user" :collapsed="collapsed" />
      </slot>
    </div>
  </aside>
</template>
```

### Composable system

| Composable | Core? | Features |
|-----------|-------|----------|
| `useSidebarCollapse` | ✅ | `collapsed`, `toggle()`, localStorage persist con key configurable |
| `useSidebarNav` | ✅ | items planos o por secciones, `isActive()`, badges opcional, roles/guard opcional |
| `useSidebarUser` | ❌ | auth store wrapper, avatar/name/role, logout button |
| `useSidebarBranding` | ❌ | logo light/dark, icon swap on collapse, badge, heartbeat animation |

Cada composable opt-in se detecta con un `if (user)` / `if (brand)` en el template. Zero configuración innecesaria.

### Style approach

Por defecto **Tailwind** + `<style scoped>` mínimo para transiciones y scrollbar custom. Quien quiera SASS sobrescribe.

### CLI flow

```
npx corpus-ui add sidebar

? Namespace del proyecto (app)
? Features: ◻ Badges ◻ Roles ◻ Branding ◻ Mobile ◻ Logout ◻ Tooltips
? Estilos: ◉ Tailwind ◯ CSS clásico

✔ Archivos generados (lista)
```

El CLI genera **exactamente el código necesario** — sin dead code de features no solicitadas.

### Feature → file mapping

| Feature | Archivos generados |
|---------|-------------------|
| Badges | `useSidebarNav.ts` incluye campo `badge` en items |
| Roles/Permisos | `useSidebarNav.ts` incluye filtrado por `roles[]` + `guard()` |
| Branding multi-tenant | `useSidebarBranding.ts` + brand section en `AppSidebar.vue` |
| Modo mobile | Clase `app-sidebar--mobile` + CSS en `AppSidebar.vue` |
| Logout button | Botón en `AppSidebarUser.vue` |
| Tooltips en colapso | Wrapper `ui-tooltip` en `AppSidebarItem.vue` |

Sin features seleccionadas: esos archivos/bloques simplemente no se generan.

## Constraints

- SSR-safe: collapse state se inicializa en `false` (server) y se hidrata en `onMounted` desde localStorage
- Compatible con Nuxt 3 SPA y SSR
- Usa componentes shadcn-vue (`UiSeparator`, `UiAvatar`, `UiBadge`, `UiTooltip`) cuando están disponibles
- Los slots permiten override completo de cualquier sección

## Non-goals

- No es un package npm publicado
- No tiene versionado semántico
- No incluye tests en el template (se agregan por separado)

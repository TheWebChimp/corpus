# Corpus UI — Sidebar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a CLI tool (`corpus-ui`) and component templates so `npx corpus-ui add sidebar` generates a fully functional collapsible sidebar in any Nuxt project.

**Architecture:** Monorepo with two packages — `cli/` (Node.js CLI via `commander`) and `templates/` (raw `.vue` + `.ts` files). Templates reference shadcn-vue components and follow Nuxt 3 conventions. Versioning via git tags; `corpus-ui.json` manifest tracks what's installed per project.

**Tech Stack:** Node.js CLI (commander + prompts + degit/pacote), Vue 3 + Nuxt 3 + Tailwind + shadcn-vue + lucide-vue-next

## Global Constraints

- All Vue components use `<script setup>` + `<template>` in SFC format
- Templates use Tailwind utility classes; `<style scoped>` only for transitions and scrollbar
- Prefixed components are `Ui*` (shadcn-vue convention in these projects)
- All composables are SSR-safe (initialize on server, hydrate in onMounted)
- Collapse state key defaults to `app:sidebar:collapsed`, configurable via prop
- Files are generated as-is (not installed as deps) — user owns the code

---

### Task 1: Repo scaffold + CLI skeleton

**Files:**
- Create: `cli/package.json`
- Create: `cli/bin/corpus-ui.js`
- Create: `cli/src/commands/add.js`
- Create: `cli/src/utils/download.js`
- Create: `cli/src/utils/manifest.js`
- Create: `templates/package.json`
- Create: `.gitignore`
- Create: `README.md`

**Interfaces:**
- Consumes: nothing
- Produces: `corpus-ui` bin with `add <component>` command, template structure

- [ ] **Step 1: Create repo root files**

```json:.gitignore
node_modules/
dist/
.tmp/
```

```markdown:README.md
# Corpus UI

Componentes compartidos para proyectos Nuxt+Express.

```bash
npx corpus-ui add sidebar
```

See `docs/superpowers/specs/2026-07-29-corpus-ui-sidebar-design.md`.
```

- [ ] **Step 2: Create CLI package.json**

```json:cli/package.json
{
  "name": "@corpus/ui-cli",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "corpus-ui": "./bin/corpus-ui.js"
  },
  "dependencies": {
    "commander": "^12.0.0",
    "prompts": "^2.4.2",
    "degit": "^2.8.4"
  }
}
```

- [ ] **Step 3: Create CLI entrypoint**

```js:cli/bin/corpus-ui.js
#!/usr/bin/env node
import { program } from 'commander';
import { addCommand } from '../src/commands/add.js';

program
  .name('corpus-ui')
  .description('Corpus UI component installer')
  .version('1.0.0');

program
  .command('add <component>')
  .description('Install a component into your project')
  .argument('[version]', 'component version (tag)')
  .action(addCommand);

program.parse();
```

- [ ] **Step 4: Create manifest utils**

```js:cli/src/utils/manifest.js
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const MANIFEST_FILE = 'corpus-ui.json';

export async function readManifest(cwd) {
  try {
    const raw = await readFile(join(cwd, MANIFEST_FILE), 'utf-8');
    return JSON.parse(raw);
  } catch {
    return { components: {} };
  }
}

export async function writeManifest(cwd, manifest) {
  await writeFile(
    join(cwd, MANIFEST_FILE),
    JSON.stringify(manifest, null, 2),
    'utf-8'
  );
}
```

- [ ] **Step 5: Create download utils stub**

```js:cli/src/utils/download.js
import { join } from 'node:path';
import { writeFile, mkdir } from 'node:fs/promises';

const REPO = 'github.com/chimpdeas/corpus-ui';

export async function downloadTemplate(component, version, dest) {
  // Uses degit to download specific tag/branch
  const degit = await import('degit');
  const emitter = degit.default(`${REPO}/templates/${component}`, {
    cache: false,
    force: true,
    ...(version ? { ref: version } : {}),
  });
  await emitter.clone(dest);
}

export async function writeFileWithDir(filePath, content) {
  await mkdir(join(filePath, '..'), { recursive: true });
  await writeFile(filePath, content, 'utf-8');
}
```

- [ ] **Step 6: Create `add` command skeleton**

```js:cli/src/commands/add.js
import prompts from 'prompts';

export async function addCommand(component, version, options) {
  const cwd = process.cwd();

  const response = await prompts([
    {
      type: 'text',
      name: 'namespace',
      message: 'Namespace del proyecto (default: app)',
      initial: 'app',
    },
    {
      type: 'multiselect',
      name: 'features',
      message: '¿Features a incluir?',
      choices: [
        { title: 'Badges', value: 'badges' },
        { title: 'Roles/Permisos', value: 'roles' },
        { title: 'Branding multi-tenant', value: 'branding' },
        { title: 'Modo mobile', value: 'mobile' },
        { title: 'Logout button', value: 'logout' },
        { title: 'Tooltips en colapso', value: 'tooltips' },
      ],
    },
    {
      type: 'select',
      name: 'style',
      message: '¿Estilos?',
      choices: [
        { title: 'Tailwind', value: 'tailwind' },
        { title: 'CSS clásico', value: 'css' },
      ],
    },
  ]);

  console.log('Installing sidebar...', { component, version, ...response });
  // Next task: actually generate files
}
```

- [ ] **Step 7: Create templates package.json**

```json:templates/package.json
{
  "name": "@corpus/ui-templates",
  "version": "1.0.0",
  "private": true
}
```

- [ ] **Step 8: Commit**

```
git init
git add -A
git commit -m "chore: repo scaffold with CLI skeleton"
git tag v1.0.0
```

---

### Task 2: `useSidebarCollapse` composable

**Files:**
- Create: `templates/sidebar/composables/useSidebarCollapse.ts`

**Interfaces:**
- Produces: `useSidebarCollapse({ key?: string, defaultCollapsed?: boolean }) => { collapsed: Ref<boolean>, toggle: () => void }`

- [ ] **Step 1: Write composable**

```ts:templates/sidebar/composables/useSidebarCollapse.ts
import { useState, onMounted } from '#imports'

interface UseSidebarCollapseOptions {
  key?: string
  defaultCollapsed?: boolean
}

export function useSidebarCollapse(options: UseSidebarCollapseOptions = {}) {
  const { key = 'app:sidebar:collapsed', defaultCollapsed = false } = options

  const collapsed = useState(key, () => defaultCollapsed)

  function toggle() {
    collapsed.value = !collapsed.value
  }

  onMounted(() => {
    const stored = localStorage.getItem(key)
    if (stored !== null) {
      collapsed.value = stored === '1'
    }
  })

  return { collapsed, toggle }
}
```

- [ ] **Step 2: Commit**

```
git add templates/sidebar/composables/useSidebarCollapse.ts
git commit -m "feat: useSidebarCollapse composable"
```

---

### Task 3: `useSidebarNav` composable

**Files:**
- Create: `templates/sidebar/composables/useSidebarNav.ts`
- Create: `templates/sidebar/types.ts`

**Interfaces:**
- Produces:
  - `SidebarItem` type
  - `SidebarSection` type
  - `useSidebarNav(config: { items: SidebarItem[], user?: Ref<User|null> }) => { sections: ComputedRef<SidebarSection[]>, isActive: (to: string) => boolean }`

- [ ] **Step 1: Create types**

```ts:templates/sidebar/types.ts
import type { Component } from 'vue'

export interface SidebarItem {
  key: string
  to: string
  label: string
  icon: Component
  badge?: () => number
  roles?: string[]
  guard?: (user: Record<string, unknown>) => boolean
}

export interface SidebarSection {
  key: string
  label: string
  items: SidebarItem[]
}
```

- [ ] **Step 2: Write composable**

```ts:templates/sidebar/composables/useSidebarNav.ts
import { computed } from 'vue'
import { useRoute } from '#imports'
import type { SidebarItem, SidebarSection } from '../types'

interface UseSidebarNavConfig {
  items: SidebarItem[]
  user?: Parameters<typeof computed>[0]
}

export function useSidebarNav(config: UseSidebarNavConfig) {
  const route = useRoute()

  function isActive(to: string) {
    if (to === '/') return route.path === '/'
    return route.path.startsWith(to)
  }

  // Build flat sections array (single section with all items)
  const sections = computed<SidebarSection[]>(() => {
    let items = config.items

    // Filter by roles if user is provided
    if (config.user) {
      const userValue = computed(config.user)
      if (userValue.value) {
        const role = (userValue.value as Record<string, unknown>).role as string | undefined
        items = items.filter((item) => {
          if (item.roles && role) {
            return item.roles.includes(role)
          }
          if (item.roles && !role) {
            return false
          }
          return true
        })
        items = items.filter((item) => {
          if (item.guard) {
            return item.guard(userValue.value as Record<string, unknown>)
          }
          return true
        })
      }
    }

    return [{ key: 'main', label: '', items }]
  })

  return { sections, isActive }
}
```

- [ ] **Step 3: Commit**

```
git add templates/sidebar/composables/useSidebarNav.ts templates/sidebar/types.ts
git commit -m "feat: useSidebarNav composable with optional roles/guards"
```

---

### Task 4: `useSidebarUser` composable

**Files:**
- Create: `templates/sidebar/composables/useSidebarUser.ts`

**Interfaces:**
- Produces: `useSidebarUser(auth: { user: Ref<{name?:string, email?:string, avatarUrl?:string, role?:string, ...}> | null, logout?: () => void }) => { user: Ref<...>, initials: ComputedRef<string>, handleLogout: () => void }`

- [ ] **Step 1: Write composable**

```ts:templates/sidebar/composables/useSidebarUser.ts
import { computed } from 'vue'

interface AuthShape {
  user: { name?: string; email?: string; avatarUrl?: string; role?: string; [key: string]: unknown } | null
  logout?: () => void
}

export function useSidebarUser(auth: { user: import('vue').Ref<AuthShape | null>, logout?: () => void }) {
  const initials = computed(() => {
    const u = auth.user?.value
    if (!u) return '?'
    const name = u.name || u.email || ''
    return name
      .split(/[\s@._-]+/)
      .filter(Boolean)
      .map((w: string) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || '?'
  })

  function handleLogout() {
    auth.logout?.()
  }

  return {
    user: auth.user,
    initials,
    handleLogout: auth.logout ? handleLogout : undefined,
  }
}
```

- [ ] **Step 2: Commit**

```
git add templates/sidebar/composables/useSidebarUser.ts
git commit -m "feat: useSidebarUser composable"
```

---

### Task 5: `useSidebarBranding` composable

**Files:**
- Create: `templates/sidebar/composables/useSidebarBranding.ts`

**Interfaces:**
- Produces: `useSidebarBranding(config: { logoUrl?: string, logoDarkUrl?: string, icon?: Component, badge?: string, heartbeat?: boolean }) => { logo: ComputedRef<string|null>, icon: Component|null, badge: string|null, heartbeat: boolean }`

- [ ] **Step 1: Write composable**

```ts:templates/sidebar/composables/useSidebarBranding.ts
import { computed } from 'vue'
import { useColorMode } from '#imports'

interface UseSidebarBrandingConfig {
  logoUrl?: string
  logoDarkUrl?: string
  icon?: unknown
  badge?: string
  heartbeat?: boolean
}

export function useSidebarBranding(config: UseSidebarBrandingConfig) {
  const colorMode = useColorMode()

  const logo = computed(() => {
    if (!config.logoUrl) return null
    if (colorMode.value === 'dark' && config.logoDarkUrl) return config.logoDarkUrl
    return config.logoUrl
  })

  return {
    logo,
    icon: config.icon || null,
    badge: config.badge || null,
    heartbeat: config.heartbeat ?? false,
  }
}
```

- [ ] **Step 2: Commit**

```
git add templates/sidebar/composables/useSidebarBranding.ts
git commit -m "feat: useSidebarBranding composable"
```

---

### Task 6: `AppSidebarItem` component

**Files:**
- Create: `templates/sidebar/components/AppSidebarItem.vue`

- [ ] **Step 1: Write component**

```vue:templates/sidebar/components/AppSidebarItem.vue
<script setup lang="ts">
import type { SidebarItem } from '../types'
import { ChevronsLeft, ChevronsRight } from 'lucide-vue-next'

const props = withDefaults(defineProps<{
  item: SidebarItem
  collapsed?: boolean
  active?: boolean
  tooltips?: boolean
}>(), {
  collapsed: false,
  active: false,
  tooltips: false,
})

defineEmits<{ click: [] }>()
</script>

<template>
  <UiTooltip v-if="tooltips && collapsed" :disabled="!collapsed">
    <UiTooltipTrigger as-child>
      <NuxtLink
        :to="item.to"
        class="nav-item"
        :class="{ active }"
        @click="$emit('click')"
      >
        <component :is="item.icon" :size="20" />
        <transition name="fade">
          <span v-if="!collapsed" class="nav-label">{{ item.label }}</span>
        </transition>
        <transition name="fade">
          <span v-if="!collapsed && item.badge && item.badge() > 0" class="nav-badge">{{ item.badge() }}</span>
        </transition>
      </NuxtLink>
    </UiTooltipTrigger>
    <UiTooltipContent side="right">{{ item.label }}</UiTooltipContent>
  </UiTooltip>

  <NuxtLink
    v-else
    :to="item.to"
    class="nav-item"
    :class="{ active }"
    :title="collapsed ? item.label : undefined"
    @click="$emit('click')"
  >
    <component :is="item.icon" :size="20" />
    <transition name="fade">
      <span v-if="!collapsed" class="nav-label">{{ item.label }}</span>
    </transition>
    <transition name="fade">
      <span v-if="!collapsed && item.badge && item.badge() > 0" class="nav-badge">{{ item.badge() }}</span>
    </transition>
  </NuxtLink>
</template>

<style scoped>
.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  color: hsl(var(--muted-foreground));
  text-decoration: none;
  font-size: 0.875rem;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  cursor: pointer;
  border: none;
  background: transparent;
  width: 100%;
  text-align: left;
  transition: background 0.2s, color 0.2s;
}

.nav-item:hover {
  background: hsl(var(--accent));
  color: hsl(var(--accent-foreground));
}

.nav-item.active {
  background: hsl(var(--primary) / 0.1);
  color: hsl(var(--primary));
  font-weight: 600;
}

.nav-item svg {
  flex-shrink: 0;
}

.nav-label {
  white-space: nowrap;
}

.nav-badge {
  margin-left: auto;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: hsl(var(--primary));
  color: hsl(var(--primary-foreground));
  font-size: 0.6875rem;
  font-weight: 700;
  line-height: 18px;
  text-align: center;
  flex-shrink: 0;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
```

- [ ] **Step 2: Commit**

```
git add templates/sidebar/components/AppSidebarItem.vue
git commit -m "feat: AppSidebarItem component with optional tooltips and badges"
```

---

### Task 7: `AppSidebarUser` component

**Files:**
- Create: `templates/sidebar/components/AppSidebarUser.vue`

- [ ] **Step 1: Write component**

```vue:templates/sidebar/components/AppSidebarUser.vue
<script setup lang="ts">
defineProps<{
  user: { name?: string; email?: string; avatarUrl?: string; role?: string } | null
  collapsed?: boolean
  initials?: string
  showLogout?: boolean
}>()

defineEmits<{ logout: [] }>()
</script>

<template>
  <div class="user-info" v-if="user">
    <UiAvatar class="user-avatar" size="sm" shape="circle">
      <UiAvatarImage v-if="user.avatarUrl" :src="user.avatarUrl" :alt="user.name" />
      <UiAvatarFallback>{{ initials || '?' }}</UiAvatarFallback>
    </UiAvatar>
    <transition name="fade">
      <div v-if="!collapsed" class="user-details">
        <span class="user-name">{{ user.name || user.email }}</span>
        <span class="user-role">{{ user.role }}</span>
      </div>
    </transition>
  </div>

  <button v-if="showLogout && collapsed" class="nav-item logout-btn" @click="$emit('logout')" title="Cerrar sesión">
    <LogOut :size="20" />
  </button>
</template>

<style scoped>
.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  overflow: hidden;
}

:deep(.app-sidebar.collapsed) .user-info {
  justify-content: center;
  padding: 10px 0;
}

.user-avatar {
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
}

.user-details {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  white-space: nowrap;
}

.user-name {
  font-size: 0.8125rem;
  font-weight: 600;
  color: hsl(var(--foreground));
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-role {
  font-size: 0.6875rem;
  color: hsl(var(--muted-foreground));
  text-transform: capitalize;
}

.logout-btn {
  margin-top: 4px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
```

- [ ] **Step 2: Commit**

```
git add templates/sidebar/components/AppSidebarUser.vue
git commit -m "feat: AppSidebarUser component with avatar and optional logout"
```

---

### Task 8: `AppSidebar` main component

**Files:**
- Create: `templates/sidebar/components/AppSidebar.vue`

- [ ] **Step 1: Write component**

```vue:templates/sidebar/components/AppSidebar.vue
<script setup lang="ts">
import { useSidebarCollapse } from '../composables/useSidebarCollapse'
import { useSidebarNav } from '../composables/useSidebarNav'
import type { SidebarItem } from '../types'

defineOptions({ name: 'AppSidebar' })

const props = withDefaults(defineProps<{
  namespace?: string
  items: SidebarItem[]
  collapsed?: boolean
  mobile?: boolean
  user?: Record<string, unknown> | null
  userInitials?: string
  showLogout?: boolean
  // Branding
  logoUrl?: string
  logoDarkUrl?: string
  brandIcon?: unknown
  brandBadge?: string
}>(),
{
  namespace: 'app',
  collapsed: false,
  mobile: false,
  user: null,
  userInitials: '?',
  showLogout: false,
  logoUrl: undefined,
  logoDarkUrl: undefined,
  brandIcon: undefined,
  brandBadge: undefined,
})

const emit = defineEmits<{
  toggle: []
  navClick: []
  logout: []
}>()

const { collapsed: isCollapsed, toggle } = useSidebarCollapse({
  key: `${props.namespace}:sidebar:collapsed`,
  defaultCollapsed: props.collapsed,
})

const { sections, isActive } = useSidebarNav({
  items: props.items,
  user: computed(() => props.user),
})

import { ChevronsLeft, ChevronsRight, LogOut } from 'lucide-vue-next'
import { computed } from 'vue'
</script>

<template>
  <aside class="app-sidebar" :class="{ collapsed: isCollapsed, 'app-sidebar--mobile': mobile }">
    <!-- Brand slot -->
    <div v-if="brandIcon || logoUrl" class="sidebar-top">
      <slot name="brand">
        <NuxtLink to="/" class="sidebar-brand">
          <!-- Collapsed: show icon only -->
          <template v-if="isCollapsed && brandIcon">
            <component :is="brandIcon" class="brand-icon" />
          </template>
          <!-- Expanded: show logo -->
          <template v-else-if="logoUrl">
            <img :src="logoUrl" :alt="brandBadge || 'logo'" class="brand-logo" />
          </template>
          <UiBadge v-if="brandBadge && !isCollapsed" variant="secondary" class="brand-badge">{{ brandBadge }}</UiBadge>
        </NuxtLink>
      </slot>
    </div>

    <!-- Nav -->
    <nav class="sidebar-nav">
      <slot>
        <template v-for="section in sections" :key="section.key">
          <div v-if="section.label && !isCollapsed" class="sidebar-section-label">{{ section.label }}</div>
          <AppSidebarItem
            v-for="item in section.items"
            :key="item.key"
            :item="item"
            :collapsed="isCollapsed"
            :active="isActive(item.to)"
            @click="emit('navClick')"
          />
        </template>
      </slot>
    </nav>

    <!-- Bottom -->
    <div class="sidebar-bottom">
      <slot name="bottom">
        <UiSeparator class="sidebar-separator" />
        <button class="nav-item collapse-toggle" @click="toggle">
          <ChevronsRight v-if="isCollapsed" :size="20" />
          <ChevronsLeft v-else :size="20" />
          <transition name="fade">
            <span v-if="!isCollapsed" class="nav-label">Colapsar</span>
          </transition>
        </button>
        <AppSidebarUser
          v-if="user"
          :user="user"
          :collapsed="isCollapsed"
          :initials="userInitials"
          :show-logout="showLogout"
          @logout="emit('logout')"
        />
      </slot>
    </div>
  </aside>
</template>

<style scoped>
.app-sidebar {
  position: fixed;
  top: 0;
  left: 0;
  height: 100dvh;
  width: 240px;
  background: hsl(var(--card));
  border-right: 1px solid hsl(var(--border));
  display: flex;
  flex-direction: column;
  transition: width 0.3s ease;
  z-index: 40;
  overflow: hidden;
}

.app-sidebar.collapsed {
  width: 64px;
}

.app-sidebar--mobile {
  height: 100%;
  width: 100%;
  border-right: none;
}

.sidebar-top {
  padding: 16px;
  flex-shrink: 0;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: hsl(var(--foreground));
  font-weight: 700;
  font-size: 1.25rem;
  white-space: nowrap;
  overflow: hidden;
}

.brand-logo {
  max-width: 80%;
  max-height: 40px;
  width: auto;
  height: auto;
  object-fit: contain;
}

.brand-icon {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  color: hsl(var(--primary));
}

.brand-badge {
  width: fit-content;
  font-size: 0.6rem;
  padding: 1px 6px;
}

.sidebar-nav {
  flex: 1;
  min-height: 0;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: hsl(var(--border)) transparent;
}

.sidebar-nav::-webkit-scrollbar {
  width: 6px;
}

.sidebar-nav::-webkit-scrollbar-thumb {
  background: hsl(var(--border));
  border-radius: 3px;
}

.sidebar-nav::-webkit-scrollbar-track {
  background: transparent;
}

.sidebar-section-label {
  font-size: 0.625rem;
  text-transform: uppercase;
  color: hsl(var(--muted-foreground));
  padding: 4px 12px;
  letter-spacing: 1px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid hsl(var(--border));
}

.sidebar-bottom {
  flex-shrink: 0;
  padding: 8px;
  padding-bottom: calc(8px + env(safe-area-inset-bottom, 0px));
}

.sidebar-separator {
  margin-bottom: 8px;
}

.collapse-toggle {
  margin-bottom: 4px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  color: hsl(var(--muted-foreground));
  text-decoration: none;
  font-size: 0.875rem;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  cursor: pointer;
  border: none;
  background: transparent;
  width: 100%;
  text-align: left;
  transition: background 0.2s, color 0.2s;
}

.nav-item:hover {
  background: hsl(var(--accent));
  color: hsl(var(--accent-foreground));
}

.nav-item:active {
  background: hsl(var(--primary) / 0.1);
  color: hsl(var(--primary));
  font-weight: 600;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
```

- [ ] **Step 2: Commit**

```
git add templates/sidebar/components/AppSidebar.vue
git commit -m "feat: AppSidebar main component with slots and all composables"
```

---

### Task 9: Template generator (CLI `add sidebar` with actual file generation)

**Files:**
- Modify: `cli/src/commands/add.js`
- Create: `templates/sidebar/_corpus-ui.json`

**Interfaces:**
- Consumes: all templates created in Tasks 2-8
- Produces: functional `corpus-ui add sidebar` that generates ready-to-use files in target project

- [ ] **Step 1: Create component manifest**

```json:templates/sidebar/_corpus-ui.json
{
  "version": "1.0.0",
  "description": "Collapsible sidebar with nav, user info, and optional branding",
  "features": {
    "badges": {
      "description": "Contadores en nav items",
      "files": ["components/AppSidebarItem.vue", "composables/useSidebarNav.ts"]
    },
    "roles": {
      "description": "Filtrado por rol del usuario",
      "files": ["composables/useSidebarNav.ts"]
    },
    "branding": {
      "description": "Logo light/dark multi-tenant",
      "files": ["composables/useSidebarBranding.ts"]
    },
    "mobile": {
      "description": "Sidebar fullscreen en mobile",
      "files": ["components/AppSidebar.vue"]
    },
    "logout": {
      "description": "Botón de cerrar sesión",
      "files": ["components/AppSidebarUser.vue", "composables/useSidebarUser.ts"]
    },
    "tooltips": {
      "description": "Tooltips en items cuando está colapsado",
      "files": ["components/AppSidebarItem.vue"]
    }
  },
  "files": {
    "core": [
      "components/AppSidebar.vue",
      "components/AppSidebarItem.vue",
      "components/AppSidebarUser.vue",
      "composables/useSidebarCollapse.ts",
      "composables/useSidebarNav.ts",
      "composables/useSidebarUser.ts",
      "composables/useSidebarBranding.ts",
      "types.ts"
    ]
  }
}
```

- [ ] **Step 2: Implement full `add` command**

```js:cli/src/commands/add.js
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import prompts from 'prompts';
import { readManifest, writeManifest } from '../utils/manifest.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATES_DIR = join(__dirname, '../../..', 'templates');

export async function addCommand(component, version) {
  const cwd = process.cwd();
  const componentDir = join(TEMPLATES_DIR, component);

  // Read component manifest
  const manifest = JSON.parse(
    await readFile(join(componentDir, '_corpus-ui.json'), 'utf-8')
  );

  const response = await prompts([
    {
      type: 'text',
      name: 'namespace',
      message: 'Namespace del proyecto (default: app)',
      initial: 'app',
    },
    {
      type: 'multiselect',
      name: 'features',
      message: '¿Features a incluir?',
      choices: Object.entries(manifest.features).map(([key, val]) => ({
        title: `${val.description}`,
        value: key,
      })),
    },
  ]);

  const featureFiles = new Set(response.features.flatMap(
    (f) => manifest.features[f]?.files || []
  ));
  const allFiles = manifest.files.core;
  const filesToCopy = allFiles.filter((f) => {
    // If no features selected, copy everything
    if (response.features.length === 0) return true;
    // If file is in any selected feature list, include it
    if (featureFiles.has(f)) return true;
    // Always include core files that aren't feature-gated
    const isFeatureOnly = Object.values(manifest.features).some((feat) =>
      feat.files.includes(f)
    );
    return !isFeatureOnly;
  });

  // Copy files
  const outputDir = join(cwd, 'components', 'layout');
  const composableDir = join(cwd, 'composables');

  for (const file of filesToCopy) {
    const sourcePath = join(componentDir, file);
    const content = await readFile(sourcePath, 'utf-8');

    // Determine destination
    let dest;
    if (file.startsWith('components/')) {
      dest = join(outputDir, file.replace('components/', ''));
    } else if (file.startsWith('composables/')) {
      dest = join(composableDir, file.replace('composables/', ''));
    } else if (file === 'types.ts') {
      dest = join(cwd, 'types', 'sidebar.ts');
    }

    if (dest) {
      await mkdir(dirname(dest), { recursive: true });
      await writeFile(dest, content, 'utf-8');
      console.log(`  ✓ ${relative(cwd, dest)}`);
    }
  }

  // Update manifest
  const projectManifest = await readManifest(cwd);
  projectManifest.components[component] = {
    version: manifest.version,
    source: 'github.com/chimpdeas/corpus-ui',
    files: filesToCopy,
    namespace: response.namespace,
    features: response.features,
  };
  await writeManifest(cwd, projectManifest);

  console.log(`\n✓ Sidebar installed. Edit components/layout/AppSidebar.vue to wire your auth/navigation.`);
}
```

- [ ] **Step 3: Commit**

```
git add .
git commit -m "feat: CLI add sidebar with template generation"
```

---

### Task 10: CLI `list`, `diff`, `update` commands

**Files:**
- Create: `cli/src/commands/list.js`
- Create: `cli/src/commands/diff.js`
- Create: `cli/src/commands/update.js`
- Modify: `cli/bin/corpus-ui.js`

- [ ] **Step 1: Create list command**

```js:cli/src/commands/list.js
import { readManifest } from '../utils/manifest.js';

export async function listCommand() {
  const cwd = process.cwd();
  const manifest = await readManifest(cwd);

  console.log('\nInstalled components:\n');
  for (const [name, info] of Object.entries(manifest.components)) {
    console.log(`  ${name} v${info.version}`);
    if (info.features?.length) {
      console.log(`    features: ${info.features.join(', ')}`);
    }
    console.log(`    files: ${info.files.length}`);
    console.log();
  }

  if (Object.keys(manifest.components).length === 0) {
    console.log('  (none installed)');
  }
}
```

- [ ] **Step 2: Create diff and update commands**

```js:cli/src/commands/diff.js
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readManifest } from '../utils/manifest.js';

export async function diffCommand(component) {
  const cwd = process.cwd();
  const manifest = await readManifest(cwd);
  const info = manifest.components[component];

  if (!info) {
    console.log(`Component "${component}" not found in corpus-ui.json`);
    return;
  }

  console.log(`\n${component} v${info.version} installed`);
  console.log(`Source: ${info.source}\n`);

  // In a full implementation, this would compare against
  // the latest template from git and show diffs
  console.log('Run `corpus-ui update sideba` to check for updates.');
}
```

```js:cli/src/commands/update.js
import { join } from 'node:path';
import { readManifest, writeManifest } from '../utils/manifest.js';
import { downloadTemplate } from '../utils/download.js';

export async function updateCommand(component, version) {
  const cwd = process.cwd();
  const manifest = await readManifest(cwd);
  const info = manifest.components[component];

  if (!info) {
    console.log(`Component "${component}" not found. Use "corpus-ui add" first.`);
    return;
  }

  const tmpDir = join(cwd, '.corpus-ui-tmp');
  await downloadTemplate(component, version, tmpDir);

  // In a full implementation: compare files, show diff, patch
  console.log(`Update mechanism ready for ${component}@${version || 'latest'}`);
}
```

- [ ] **Step 3: Wire into CLI**

```js:cli/bin/corpus-ui.js
#!/usr/bin/env node
import { program } from 'commander';
import { addCommand } from '../src/commands/add.js';
import { listCommand } from '../src/commands/list.js';
import { diffCommand } from '../src/commands/diff.js';
import { updateCommand } from '../src/commands/update.js';

program.name('corpus-ui').description('Corpus UI component installer').version('1.0.0');

program.command('add <component>').description('Install a component into your project').argument('[version]').action(addCommand);

program.command('list').description('List installed components').action(listCommand);

program.command('diff <component>').description('Check for changes between installed and latest').action(diffCommand);

program.command('update <component>').description('Update component to latest version').argument('[version]').action(updateCommand);

program.parse();
```

- [ ] **Step 4: Commit + tag**

```
git add .
git commit -m "feat: list, diff, update CLI commands"
git tag v1.0.0
```

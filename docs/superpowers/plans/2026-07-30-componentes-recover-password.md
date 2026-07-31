# Componentes como patrones + Recover Password Implementation Plan

> **Para agentes:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development o superpowers:executing-plans. Pasos con checkbox (`- [ ]`).

**Goal:** Descomponer el login-page en componentes reutilizables como patrones propios (08-vue-components) y construir la feature completa de recover password (magic link) en Scarlett, extrayéndola al corpus.

**Architecture:** Parte A descompone el patrón Login Page en `PasswordField` + `RememberedUserCard` como patrones propios (convención datatable-x: carpeta + .vue + README + leaf en index.yaml), y reescribe `03-nuxt/login-page.md` para componerlos. Parte B implementa en Scarlett (monorepo `D:\Work\scarlett\scarlett`) dos endpoints de auth (JWT stateless 15min + email Mandrill vía `emailService`) y un componente frontend `RecoverPassword` con magic link a la página de password change. Ambos se extraen al corpus como patrones nuevos.

**Tech Stack:** Express 5 + zod + bcryptjs + jsonwebtoken (API), Nuxt 3 + shadcn-vue + vue-i18n (dashboard), Astro + Tailwind v4 (corpus site).

## Global Constraints

- Scarlett: NO commit/push — el repo tiene trabajo activo. Solo working tree.
- Corpus: commit + push a `main` (deploy automático del sitio).
- Anti-enumeración: forgot-password siempre responde `{ ok: true }`.
- Token reset: JWT `{ identityId, type: 'password-reset' }`, exp 15min, `config.jwt.secret` (stateless como accept-invite).
- `Identity.email` es `@unique` (schema.prisma:271) → `findUnique`.
- Componentes corpus en convención datatable-x: `08-vue-components/<name>/<Name>.vue` + `README.md`.
- i18n keys nuevas en `packages/dashboard/i18n/locales/es.json` + `en.json`.
- Password >= 8 chars.

---

### Task 1: Backend Scarlett — endpoints forgot-password / reset-password

**Files:**
- Modify: `D:\Work\scarlett\scarlett\packages\api\src\config\index.js`
- Modify: `D:\Work\scarlett\scarlett\packages\api\src\routes\auth.js`

- [ ] **Step 1: Agregar `frontendUrl` a config**

En `config` (junto a `publicApiBaseUrl`):
```js
frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
```

- [ ] **Step 2: Agregar schemas + endpoints en auth.js**

Importar `emailService` y `logger` arriba (junto a los imports existentes de auth.js):
```js
import * as emailService from '../services/emailService.js';
import logger from '../utils/logger.js';
```

Schemas (junto a los schemas existentes):
```js
const forgotPasswordSchema = z.object({
	email: z.string().email(),
});

const resetPasswordSchema = z.object({
	token: z.string().min(1),
	password: z.string().min(8),
});
```

Endpoints (al final del router, antes de export):
```js
router.post('/forgot-password', authLimiter, validateBody(forgotPasswordSchema), async(req, res) => {
	const { email } = req.body;
	const identity = await prisma.identity.findUnique({ where: { email } });
	if (identity) {
		const token = jwt.sign(
			{ identityId: identity.id, type: 'password-reset' },
			config.jwt.secret,
			{ expiresIn: '15m' },
		);
		const link = `${config.frontendUrl}/password-change?token=${token}`;
		await emailService.send({
			to: email,
			subject: 'Recuperá tu contraseña',
			text: `Hacé click en este link para cambiar tu contraseña:\n${link}`,
			html: `<p>Hacé click en este link para cambiar tu contraseña:</p><p><a href="${link}">${link}</a></p>`,
		}).catch((err) => logger.error({ err, email }, 'forgot-password.email.failed'));
	}
	res.json({ ok: true });
});

router.post('/reset-password', authLimiter, validateBody(resetPasswordSchema), async(req, res) => {
	let payload;
	try {
		payload = jwt.verify(req.body.token, config.jwt.secret);
	} catch {
		throw new UnauthorizedError('Invalid or expired reset token');
	}
	if (payload.type !== 'password-reset') throw new UnauthorizedError('Invalid or expired reset token');

	const passwordHash = await bcrypt.hash(req.body.password, 10);
	await prisma.identity.update({ where: { id: payload.identityId }, data: { passwordHash } });
	res.json({ ok: true });
});
```

- [ ] **Step 3: Verificación** — `node --check` de auth.js y config/index.js. No hay tests unitarios para routes en Scarlett.

---

### Task 2: Frontend Scarlett — PasswordField + RecoverPassword + páginas

**Files:**
- Create: `D:\Work\scarlett\scarlett\packages\dashboard\app\components\auth\PasswordField.vue`
- Create: `D:\Work\scarlett\scarlett\packages\dashboard\app\components\auth\RecoverPassword.vue`
- Create: `D:\Work\scarlett\scarlett\packages\dashboard\app\pages\forgot-password.vue`
- Create: `D:\Work\scarlett\scarlett\packages\dashboard\app\pages\password-change.vue`
- Modify: `D:\Work\scarlett\scarlett\packages\dashboard\app\pages\login.vue`
- Modify: `D:\Work\scarlett\scarlett\packages\dashboard\i18n\locales\es.json`, `en.json`

- [ ] **Step 1: PasswordField.vue** — componente con toggle mostrar/ocultar + método `focus()` (misma mecánica que login.vue actual: `$el?.querySelector('input')`)

```vue
<template>
	<div class="password-wrapper">
		<ui-input
			:id="id"
			ref="inputRef"
			:model-value="modelValue"
			:type="showPassword ? 'text' : 'password'"
			:placeholder="placeholder"
			:autocomplete="autocomplete"
			:required="required"
			@update:model-value="$emit('update:modelValue', $event)"
		/>
		<button type="button" class="password-toggle" tabindex="-1" @click="showPassword = !showPassword">
			<eye-off v-if="showPassword" :size="16" />
			<eye v-else :size="16" />
		</button>
	</div>
</template>

<script setup>
	import { ref, nextTick } from 'vue';
	import { Eye, EyeOff } from 'lucide-vue-next';

	const props = defineProps({
		id: { type: String, default: 'password' },
		modelValue: { type: String, default: '' },
		placeholder: { type: String, default: '' },
		autocomplete: { type: String, default: 'current-password' },
		required: { type: Boolean, default: false },
	});
	defineEmits(['update:modelValue']);

	const showPassword = ref(false);
	const inputRef = ref(null);

	async function focus() {
		await nextTick();
		const node = inputRef.value?.$el || inputRef.value;
		const inputEl = node?.querySelector?.('input') || node;
		inputEl?.focus?.();
	}

	defineExpose({ focus });
</script>

<style scoped>
	.password-wrapper { position: relative; }
	.password-wrapper :deep(input) { padding-right: 2.5rem; }
	.password-toggle {
		position: absolute; right: 0.625rem; top: 50%; transform: translateY(-50%);
		background: none; border: none; padding: 0; cursor: pointer;
		color: hsl(var(--muted-foreground)); display: flex; align-items: center;
	}
	.password-toggle:hover { color: hsl(var(--foreground)); }
</style>
```

- [ ] **Step 2: RecoverPassword.vue** — máquina de 2 estados (`request` / `change`), endpoints por props, `useApi()` + `$t()`

```vue
<template>
	<div>
		<div class="recover-header">
			<h2 class="recover-welcome">{{ $t('recover.title') }}</h2>
			<p class="recover-tagline">{{ $t('recover.subtitle') }}</p>
		</div>

		<div v-if="error" class="recover-error">{{ error }}</div>

		<form v-if="mode === 'request' && !sent" class="recover-form" @submit.prevent="submitRequest">
			<div class="form-field">
				<ui-label for="email">{{ $t('auth.email') }}</ui-label>
				<ui-input id="email" v-model="email" type="email" :placeholder="$t('auth.email')" required autocomplete="email" />
			</div>
			<ui-button type="submit" class="w-full" :disabled="loading">
				{{ loading ? $t('common.loading') : $t('recover.submitRequest') }}
			</ui-button>
		</form>

		<div v-else-if="mode === 'request'" class="recover-sent">
			<p>{{ $t('recover.sent') }}</p>
			<button type="button" class="recover-link" @click="goLogin">{{ $t('auth.goToLogin') }}</button>
		</div>

		<form v-else class="recover-form" @submit.prevent="submitChange">
			<div class="form-field">
				<ui-label for="new-password">{{ $t('recover.newPassword') }}</ui-label>
				<PasswordField id="new-password" v-model="password" autocomplete="new-password" required />
			</div>
			<div class="form-field">
				<ui-label for="confirm-password">{{ $t('recover.confirmPassword') }}</ui-label>
				<PasswordField id="confirm-password" v-model="confirm" autocomplete="new-password" required />
			</div>
			<div v-if="password && confirm && password !== confirm" class="recover-error">
				{{ $t('recover.mismatch') }}
			</div>
			<ui-button type="submit" class="w-full" :disabled="loading || !password || password !== confirm">
				{{ loading ? $t('common.loading') : $t('recover.submitChange') }}
			</ui-button>
		</form>

		<div v-if="mode === 'change' && success" class="recover-sent">
			<p>{{ $t('recover.success') }}</p>
			<button type="button" class="recover-link" @click="goLogin">{{ $t('auth.goToLogin') }}</button>
		</div>
	</div>
</template>

<script setup>
	import { ref } from 'vue';
	import PasswordField from './PasswordField.vue';

	const props = defineProps({
		mode: { type: String, default: 'request' }, // 'request' | 'change'
		requestEndpoint: { type: String, default: '/api/proxy/auth/forgot-password' },
		changeEndpoint: { type: String, default: '/api/proxy/auth/reset-password' },
		token: { type: String, default: '' },
	});

	const api = useApi();
	const router = useRouter();

	const email = ref('');
	const password = ref('');
	const confirm = ref('');
	const loading = ref(false);
	const error = ref('');
	const sent = ref(false);
	const success = ref(false);

	function goLogin() {
		router.push('/login');
	}

	async function submitRequest() {
		loading.value = true;
		error.value = '';
		try {
			await api.post(props.requestEndpoint, { email: email.value });
			sent.value = true;
		} catch {
			error.value = 'No se pudo procesar la solicitud';
		} finally {
			loading.value = false;
		}
	}

	async function submitChange() {
		loading.value = true;
		error.value = '';
		try {
			await api.post(props.changeEndpoint, { token: props.token, password: password.value });
			success.value = true;
		} catch {
			error.value = 'El link es inválido o expiró';
		} finally {
			loading.value = false;
		}
	}
</script>

<style scoped>
	.recover-header { text-align: center; margin-bottom: 1.5rem; }
	.recover-welcome { font-family: var(--font-serif), serif; font-size: 2rem; margin-bottom: 0; }
	.recover-tagline { font-size: 0.75rem; color: hsl(var(--muted-foreground)); text-transform: uppercase; letter-spacing: 1px; }
	.recover-form { display: flex; flex-direction: column; gap: 16px; }
	.form-field { display: flex; flex-direction: column; gap: 6px; font-size: 0.875rem; }
	.recover-error {
		padding: 10px 12px; border-radius: 6px; font-size: 0.875rem;
		color: hsl(var(--destructive)); background: hsl(var(--destructive) / 0.1);
		border: 1px solid hsl(var(--destructive) / 0.3);
	}
	.recover-sent { text-align: center; padding: 1rem 0; color: hsl(var(--foreground)); }
	.recover-link { background: none; border: none; color: hsl(var(--primary)); cursor: pointer; font-size: 0.875rem; margin-top: 1rem; }
	.recover-link:hover { text-decoration: underline; }
</style>
```

- [ ] **Step 3: Páginas** (layout auth, mismas convenciones que login.vue)

`forgot-password.vue`:
```vue
<template>
	<RecoverPassword mode="request" />
</template>

<script setup>
	import RecoverPassword from '~/components/auth/RecoverPassword.vue';
	definePageMeta({ layout: 'auth' });
	useHead({ title: () => `${ t('recover.title') } | ${ t('app.name') }` });
	const { t } = useI18n();
</script>
```

`password-change.vue`:
```vue
<template>
	<RecoverPassword mode="change" :token="token" />
</template>

<script setup>
	import RecoverPassword from '~/components/auth/RecoverPassword.vue';
	definePageMeta({ layout: 'auth' });
	const route = useRoute();
	const token = typeof route.query.token === 'string' ? route.query.token : '';
	useHead({ title: () => `${ t('recover.changeTitle') } | ${ t('app.name') }` });
	const { t } = useI18n();
</script>
```

- [ ] **Step 4: Link en login.vue** — debajo de `login-mode-toggle`, dentro del `<form>`:

```vue
<button type="button" class="login-mode-toggle" @click="router.push('/forgot-password')">
	{{ $t('recover.forgotPassword') }}
</button>
```

- [ ] **Step 5: i18n** — agregar a `es.json` y `en.json` (misma forma que `auth`):

`es.json`:
```json
"recover": {
	"title": "Recuperá tu contraseña",
	"changeTitle": "Cambiar contraseña",
	"subtitle": "Te enviamos un link mágico",
	"forgotPassword": "¿Olvidaste tu contraseña?",
	"submitRequest": "Enviar link",
	"sent": "Si existe una cuenta con ese email, te enviamos un link mágico para cambiar tu contraseña.",
	"newPassword": "Nueva contraseña",
	"confirmPassword": "Confirmar contraseña",
	"mismatch": "Las contraseñas no coinciden",
	"submitChange": "Cambiar contraseña",
	"success": "¡Contraseña actualizada! Ya podés iniciar sesión."
}
```

`en.json`:
```json
"recover": {
	"title": "Recover your password",
	"changeTitle": "Change password",
	"subtitle": "We'll send you a magic link",
	"forgotPassword": "Forgot your password?",
	"submitRequest": "Send link",
	"sent": "If an account exists for that email, we sent you a magic link to change your password.",
	"newPassword": "New password",
	"confirmPassword": "Confirm password",
	"mismatch": "Passwords do not match",
	"submitChange": "Change password",
	"success": "Password updated! You can sign in now."
}
```

- [ ] **Step 6: Verificación** — `node --check` no aplica a .vue. Revisar que `t` no esté usado antes de declararse en los templates (corregir: usar `const { t } = useI18n()` antes del template o usar `$t`). NO correr build de Nuxt completo (lento); confiar en revisión manual de imports.

---

### Task 3: Corpus — PasswordField + RememberedUserCard como patrones propios

**Files:**
- Create: `08-vue-components/password-field/PasswordField.vue` (copia del de Scarlett, Task 2)
- Create: `08-vue-components/password-field/README.md`
- Create: `08-vue-components/remembered-user-card/RememberedUserCard.vue`
- Create: `08-vue-components/remembered-user-card/README.md`
- Modify: `index.yaml`

- [ ] **Step 1: Copiar PasswordField.vue** del creado en Scarlett a `08-vue-components/password-field/PasswordField.vue`

- [ ] **Step 2: README de password-field** — deps (shadcn-vue `ui-input`, lucide-vue-next), tabla API (props: id, modelValue, placeholder, autocomplete, required; emit: update:modelValue; método: focus), ejemplo de uso.

- [ ] **Step 3: RememberedUserCard.vue** (de la variante Jom del login — real, con avatar/iniciales + hidden email input):

```vue
<template>
	<div class="remembered-card">
		<div class="remembered-avatar">
			<img v-if="user.avatarUrl" :src="user.avatarUrl" :alt="user.email" />
			<span v-else class="remembered-avatar-initial">{{ initial(user.name || user.email) }}</span>
		</div>
		<div class="remembered-info">
			<span class="remembered-name">{{ user.name || user.email }}</span>
			<span v-if="user.name" class="remembered-email">{{ user.email }}</span>
		</div>
		<input type="email" :value="user.email" autocomplete="username" hidden readonly />
	</div>
</template>

<script setup>
	const props = defineProps({
		user: { type: Object, required: true }, // { name?, email, avatarUrl? }
	});

	function initial(s) {
		return (s || '?').trim().charAt(0).toUpperCase();
	}
</script>

<style scoped>
	.remembered-card {
		display: flex; align-items: center; gap: 12px; padding: 12px 14px;
		border-radius: 12px; background: hsl(var(--muted) / 0.6); border: 1px solid hsl(var(--border));
	}
	.remembered-avatar {
		width: 44px; height: 44px; border-radius: 50%; overflow: hidden; flex: none;
		background: linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary) / 0.6));
		display: flex; align-items: center; justify-content: center;
		color: hsl(var(--primary-foreground)); font-weight: 600;
	}
	.remembered-avatar img { width: 100%; height: 100%; object-fit: cover; }
	.remembered-avatar-initial { text-transform: uppercase; }
	.remembered-info { display: flex; flex-direction: column; min-width: 0; flex: 1; }
	.remembered-name {
		font-weight: 600; font-size: 0.95rem; color: hsl(var(--foreground));
		overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
	}
	.remembered-email {
		font-size: 0.75rem; color: hsl(var(--muted-foreground));
		overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
	}
</style>
```

- [ ] **Step 4: README de remembered-user-card** — props (`user: { name?, email, avatarUrl? }`), propósito (autofill del browser vía hidden input), ejemplo.

- [ ] **Step 5: index.yaml** — registrar:
```yaml
      - id: "08-02"
        label: PasswordField
        file: 08-vue-components/password-field/README.md
      - id: "08-03"
        label: RememberedUserCard
        file: 08-vue-components/remembered-user-card/README.md
```

---

### Task 4: Corpus — reescribir login-page.md para componer

**Files:**
- Modify: `03-nuxt/login-page.md`

- [ ] **Step 1: Reescribir** — mantener la orquestación (refs, focusPassword vía `PasswordField.focus()`, onSubmit con errores por status, forgetUser, redirect, extensión multi-tenant opcional), reemplazar el template de password field y la remembered-card por imports + uso con link a 08-02/08-03. Estimar ~180 líneas.

- [ ] **Step 2: Build site** — `cd site && yarn build` (esperar 67 páginas).

---

### Task 5: Corpus — patrón RecoverPassword (frontend)

**Files:**
- Create: `08-vue-components/recover-password/RecoverPassword.vue` (copia del de Scarlett)
- Create: `08-vue-components/recover-password/README.md`
- Modify: `index.yaml`

- [ ] **Step 1: Copiar RecoverPassword.vue** del de Scarlett (con el import de PasswordField apuntando a `./PasswordField.vue` — o documentar que usa 08-02).

- [ ] **Step 2: README** — deps (shadcn-vue, PasswordField 08-02, lucide-vue-next), props (mode, requestEndpoint, changeEndpoint, token), estados, ejemplo.

- [ ] **Step 3: index.yaml** — leaf `08-04 RecoverPassword` → `08-vue-components/recover-password/README.md`.

---

### Task 6: Corpus — patrón backend password-recovery

**Files:**
- Create: `02-express-api/password-recovery.md`
- Modify: `index.yaml`

- [ ] **Step 1: Escribir el patrón** — problema (recovery sin fricción), código real de los dos endpoints (Task 1), detalles: JWT stateless 15min, anti-enumeración (`{ ok: true }` siempre), email con `emailService.send` (Mandrill), `frontendUrl` config, cuándo usarlo (y cuándo NO — si no hay infra de email, hacer fallback).

- [ ] **Step 2: index.yaml** — leaf `02-29 Password Recovery` → `02-express-api/password-recovery.md`.

---

### Task 7: Verificación final + push

**Files:**
- Modify: `index.yaml` (si faltó algo)

- [ ] **Step 1: Build site** — `cd site && yarn build` → esperar 68 patrones / 71 páginas (64 + 4 leaves nuevos).
- [ ] **Step 2: Smoke test** — `yarn preview` + verificar las páginas nuevas (02/password-recovery, 08/password-field, 08/remembered-user-card, 08/recover-password, 03/login-page) responden 200.
- [ ] **Step 3: Commit + push corpus** — un solo commit con todo lo del corpus.
- [ ] **Step 4: Confirmar deploy** — `gh run watch` del workflow, verificar URLs en producción.
- [ ] **Step 5: Resumen** — qué quedó en Scarlett (working tree, sin commit) y qué en el corpus.

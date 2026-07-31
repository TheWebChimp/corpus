# Login Page

## Patrón

Una sola implementación de `pages/login.vue` para dashboard Nuxt: header centrado (logo + welcome + tagline), flujo de **usuario recurrente** que recuerda el último login y reduce el login a "tipear la contraseña", manejo de errores por status HTTP y submit con estado de loading. Usa `definePageMeta({ layout: 'auth' })` con el layout público centrado.

```vue
<!-- pages/login.vue -->
<template>
	<div>
		<div class="login-header">
			<Logo class="login-logo" />
			<h2 class="login-welcome">Bienvenido de vuelta</h2>
			<p class="login-tagline">Es hora de hacer algo excepcional</p>
		</div>

		<form class="login-form" @submit.prevent="onSubmit">
			<div v-if="errorMessage" class="login-error">
				{{ errorMessage }}
			</div>

			<div v-if="rememberedUser" class="remembered-card">
				<div class="remembered-avatar">
					<img v-if="rememberedUser.avatarUrl" :src="rememberedUser.avatarUrl" :alt="rememberedUser.email" />
					<span v-else class="remembered-avatar-initial">{{ initial(rememberedUser.email) }}</span>
				</div>
				<div class="remembered-info">
					<span class="remembered-name">{{ rememberedUser.name || rememberedUser.email }}</span>
					<span v-if="rememberedUser.name" class="remembered-email">{{ rememberedUser.email }}</span>
				</div>
				<input type="email" :value="rememberedUser.email" autocomplete="username" hidden readonly />
			</div>

			<div v-else class="form-field">
				<label for="email">Email</label>
				<input
					id="email"
					v-model="email"
					type="email"
					autocomplete="username"
					placeholder="tu@email.com"
					required
				/>
			</div>

			<div class="form-field">
				<label for="password">Contraseña</label>
				<div class="password-wrapper">
					<input
						id="password"
						ref="passwordInput"
						v-model="password"
						:type="showPassword ? 'text' : 'password'"
						autocomplete="current-password"
						placeholder="Tu contraseña"
						required
					/>
					<button type="button" class="password-toggle" tabindex="-1" @click="showPassword = !showPassword">
						<EyeOff v-if="showPassword" :size="16" />
						<Eye v-else :size="16" />
					</button>
				</div>
			</div>

			<button type="submit" class="submit-btn" :disabled="submitting">
				{{ submitting ? 'Entrando…' : 'Ingresar' }}
			</button>

			<button v-if="rememberedUser" type="button" class="not-me-btn" @click="forgetUser">
				<UserX :size="14" /> No soy yo
			</button>
		</form>
	</div>
</template>

<script setup>
	import { ref, nextTick, onMounted } from 'vue'
	import { Eye, EyeOff, UserX } from 'lucide-vue-next'
	import { useAuth } from '~/composables/useAuth'

	definePageMeta({ layout: 'auth' })

	const { login } = useAuth()

	const email = ref('')
	const password = ref('')
	const showPassword = ref(false)
	const submitting = ref(false)
	const errorMessage = ref('')
	const passwordInput = ref(null)
	const rememberedUser = ref(null)

	function initial(s) {
		return (s || '?').trim().charAt(0).toUpperCase()
	}

	async function focusPassword() {
		await nextTick()
		const node = passwordInput.value?.$el || passwordInput.value
		const inputEl = node?.querySelector?.('input') || node
		inputEl?.focus?.()
	}

	onMounted(async () => {
		const last = useAuthStore().lastUser
		if (last?.email) {
			rememberedUser.value = last
			email.value = last.email
			await focusPassword()
		}
	})

	async function onSubmit() {
		if (submitting.value) return
		submitting.value = true
		errorMessage.value = ''
		try {
			const submitEmail = rememberedUser.value?.email || email.value
			await login({ email: submitEmail, password: password.value })
			await navigateTo('/')
		} catch (err) {
			const status = err?.response?.status ?? err?.status ?? 0
			if (status === 401) {
				errorMessage.value = 'Credenciales inválidas'
			} else if (status >= 500) {
				errorMessage.value = 'Error del servidor. Intentá de nuevo.'
			} else {
				errorMessage.value = 'No se pudo iniciar sesión'
			}
		} finally {
			submitting.value = false
		}
	}

	function forgetUser() {
		useAuthStore().forgetLastUser()
		rememberedUser.value = null
		email.value = ''
		password.value = ''
		errorMessage.value = ''
	}
</script>

<style scoped>
	.login-header {
		text-align: center;
		margin-bottom: 1.5rem;
	}

	.login-logo {
		display: block;
		width: 4rem;
		height: auto;
		margin: 0 auto 1rem;
		color: hsl(var(--primary));
	}

	.login-welcome {
		font-family: var(--font-heading);
		font-size: 1.5rem;
		font-weight: 600;
		letter-spacing: -0.01em;
		margin-bottom: 0;
	}

	.login-tagline {
		font-size: 0.75rem;
		color: hsl(var(--muted-foreground));
		text-transform: uppercase;
		letter-spacing: 1px;
	}

	.login-form {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.form-field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 0.875rem;
	}

	.login-error {
		padding: 10px 12px;
		border-radius: 6px;
		font-size: 0.875rem;
		color: hsl(var(--destructive));
		background: hsl(var(--destructive) / 0.1);
		border: 1px solid hsl(var(--destructive) / 0.3);
	}

	.password-wrapper {
		position: relative;
	}

	.password-wrapper input {
		padding-right: 2.5rem;
	}

	.password-toggle {
		position: absolute;
		right: 0.625rem;
		top: 50%;
		transform: translateY(-50%);
		background: none;
		border: none;
		padding: 0;
		cursor: pointer;
		color: hsl(var(--muted-foreground));
		display: flex;
		align-items: center;
	}

	.password-toggle:hover {
		color: hsl(var(--foreground));
	}

	.remembered-card {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 14px;
		border-radius: 12px;
		background: hsl(var(--muted) / 0.6);
		border: 1px solid hsl(var(--border));
	}

	.remembered-avatar {
		width: 44px;
		height: 44px;
		border-radius: 50%;
		overflow: hidden;
		flex: none;
		background: linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary) / 0.6));
		display: flex;
		align-items: center;
		justify-content: center;
		color: hsl(var(--primary-foreground));
		font-weight: 600;
	}

	.remembered-avatar img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.remembered-avatar-initial {
		text-transform: uppercase;
	}

	.remembered-info {
		display: flex;
		flex-direction: column;
		min-width: 0;
		flex: 1;
	}

	.remembered-name {
		font-weight: 600;
		font-size: 0.95rem;
		color: hsl(var(--foreground));
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.remembered-email {
		font-size: 0.75rem;
		color: hsl(var(--muted-foreground));
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.not-me-btn {
		background: none;
		border: none;
		color: hsl(var(--muted-foreground));
		font-size: 0.8rem;
		padding: 6px;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		justify-content: center;
	}
</style>
```

## Requisitos del store

El patrón depende de dos cosas en `useAuth` / el store de auth:

- `lastUser` — último usuario persistido (guardar en login exitoso, limpiar con `forgetLastUser`). Guarda `{ email, name, avatarUrl }`.
- `login({ email, password })` — lanza el error con `.status` para poder distinguir 401 / 5xx.

## Extensión multi-tenant (opcional)

Si el sistema tiene **identidad unificada** (varios workspaces o roles por cuenta, ej. tenant + admin + partner), después del login exitoso hay que elegir destino. Agregar al script:

```js
const LAST_DESTINATION_KEY = 'app_last_destination'

const showChooser = ref(false)
const chooserDestinations = ref([])
const lastDestination = ref(null)

function getLastDestination() {
	if (!import.meta.client) return null
	try { return localStorage.getItem(LAST_DESTINATION_KEY) } catch { return null }
}

function rememberDestination(id) {
	if (!import.meta.client) return
	try { localStorage.setItem(LAST_DESTINATION_KEY, id) } catch { /* storage bloqueado */ }
}

function buildDestinations(data) {
	const destinations = (data.workspaces || []).map((w) => ({
		id: `tenant:${w.tenantId}`,
		type: 'tenant',
		tenantId: w.tenantId,
		name: w.name,
	}))
	if (data.isSuperAdmin && data.adminToken) {
		destinations.push({ id: 'admin', type: 'admin', name: 'Admin' })
	}
	if (data.partner && data.partnerToken) {
		destinations.push({ id: 'partner', type: 'partner', name: 'Partner' })
	}
	return destinations
}

async function goToDestination(destination) {
	if (!destination) { await navigateTo('/'); return }
	rememberDestination(destination.id)
	if (destination.type === 'admin') {
		await navigateTo('/admin')
	} else if (destination.type === 'partner') {
		await navigateTo('/partner')
	} else {
		if (authStore.tenant?.id !== destination.tenantId) {
			await authStore.switchWorkspace(destination.tenantId)
		}
		await navigateTo('/')
	}
}
```

En `onSubmit`, reemplazar `await navigateTo('/')` por:

```js
const destinations = buildDestinations(data)
if (destinations.length > 1) {
	chooserDestinations.value = destinations
	lastDestination.value = getLastDestination()
	showChooser.value = true
} else {
	await goToDestination(destinations[0] || null)
}
```

## Cuándo usarlo

- Cualquier dashboard Nuxt con layout `auth.vue` — esta es la estructura canónica de login
- El flujo de usuario recurrente solo aporta si el último login se puede persistir de forma segura (nunca guardar el password)
- La extensión multi-tenant **solo** si hay identidad unificada (varios workspaces/roles por cuenta)
- **No usarlo** para single-tenant donde no interesa el "remember me" — en ese caso basta el form básico (header + email + password + submit)

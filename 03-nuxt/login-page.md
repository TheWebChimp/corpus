# Login Page

## Patrón

Página pública con `definePageMeta({ layout: 'auth' })`: header centrado (logo + welcome + tagline), form de email/password con toggle de visibilidad, botón de submit con estado de loading y banner de error. En 3 de 4 dashboards (Jom, Centurion, SirDashboard) hay un flujo de **usuario recurrente** que recuerda el último login y baja la fricción. Scarlett agrega el **selector de destino multi-tenant** post-login.

```vue
<!-- pages/login.vue — Scarlett (estructura base) -->
<template>
	<div>
		<div class="login-header mb-4">
			<svgo-logo class="login-logo" />
			<h2 class="login-welcome">Welcome Back</h2>
			<p class="login-tagline">It's time to do something outstanding</p>
		</div>

		<form @submit.prevent="handleSubmit" class="login-form">
			<div v-if="error" class="login-error">
				{{ $t('auth.error') }}
			</div>

			<div class="form-field">
				<ui-label for="email">{{ $t('auth.email') }}</ui-label>
				<ui-input id="email" v-model="email" type="email" required />
			</div>

			<div class="form-field">
				<ui-label for="password">{{ $t('auth.password') }}</ui-label>
				<div class="password-wrapper">
					<ui-input
						id="password"
						v-model="password"
						:type="showPassword ? 'text' : 'password'"
						required
					/>
					<button type="button" class="password-toggle" @click="showPassword = !showPassword" tabindex="-1">
						<eye-off v-if="showPassword" :size="16" />
						<eye v-else :size="16" />
					</button>
				</div>
			</div>

			<ui-button type="submit" class="w-full" :disabled="loading">
				{{ loading ? $t('common.loading') : $t('auth.submit') }}
			</ui-button>
		</form>
	</div>
</template>

<script setup>
	import { useAuthStore } from '~/stores/auth'

	definePageMeta({ layout: 'auth' })

	const authStore = useAuthStore()
	const router = useRouter()

	const email = ref('')
	const password = ref('')
	const showPassword = ref(false)
	const loading = ref(false)
	const error = ref(false)

	async function handleSubmit() {
		error.value = false
		loading.value = true
		try {
			await authStore.login(email.value, password.value)
			await router.push('/')
		} catch(e) {
			error.value = true
		} finally {
			loading.value = false
		}
	}
</script>
```

## Variante: usuario recurrente (Jom, Centurion, SirDashboard)

Recuerda el último admin en el store (persistido), muestra una card con avatar/iniciales + email, pre-fill del email, foco directo al password y botón "No soy yo". Los 3 implementan exactamente la misma mecánica.

```vue
<!-- pages/login.vue — Jom -->
<template>
	<form class="login-form" @submit.prevent="onSubmit">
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
			<ui-label for="email">Email</ui-label>
			<ui-input id="email" v-model="email" type="email" autocomplete="username" required />
		</div>

		<div class="form-field">
			<ui-label for="password">Contraseña</ui-label>
			<div class="password-wrapper">
				<ui-input
					id="password"
					ref="passwordInput"
					v-model="password"
					:type="showPassword ? 'text' : 'password'"
					autocomplete="current-password"
					required
				/>
				<button type="button" class="password-toggle" tabindex="-1" @click="showPassword = !showPassword">
					<eye-off v-if="showPassword" :size="16" />
					<eye v-else :size="16" />
				</button>
			</div>
		</div>

		<ui-button type="submit" class="w-full" :disabled="submitting">
			{{ submitting ? 'Cargando…' : 'Ingresar' }}
		</ui-button>

		<button v-if="rememberedUser" type="button" class="not-me-btn" @click="forgetUser">
			<user-x :size="14" /> No soy yo
		</button>
	</form>
</template>

<script setup>
	const passwordInput = ref(null)
	const rememberedUser = ref(null)

	async function focusPassword() {
		await nextTick()
		const node = passwordInput.value?.$el || passwordInput.value
		const inputEl = node?.querySelector?.('input') || node
		inputEl?.focus?.()
	}

	onMounted(async () => {
		const last = store.lastAdmin
		if(last?.email) {
			rememberedUser.value = last
			email.value = last.email
			await focusPassword()
		}
	})

	async function onSubmit() {
		if(submitting.value) return
		submitting.value = true
		errorMessage.value = ''
		try {
			const submitEmail = rememberedUser.value?.email || email.value
			await login({ email: submitEmail, password: password.value })
		} catch(err) {
			const status = err?.response?.status ?? err?.status ?? 0
			if(status === 401) {
				errorMessage.value = 'Credenciales inválidas'
			} else if(status >= 500) {
				errorMessage.value = 'Error del servidor. Intentá de nuevo.'
			} else {
				errorMessage.value = 'No se pudo iniciar sesión'
			}
		} finally {
			submitting.value = false
		}
	}

	function forgetUser() {
		store.forgetLastAdmin()
		rememberedUser.value = null
		email.value = ''
		password.value = ''
		errorMessage.value = ''
	}
</script>
```

## Variante: selector de destino multi-tenant (Scarlett)

Con identidad unificada, un login puede abrir a múltiples destinos (workspaces tenant + admin + partner). Tras autenticar, si hay más de un destino se muestra un chooser; si hay uno solo se navega directo. El último destino elegido se persiste en localStorage.

```vue
<!-- pages/login.vue — Scarlett (solo la lógica de destino) -->
<script setup>
	const LAST_DESTINATION_KEY = 'scarlett_last_destination'

	const showChooser = ref(false)
	const chooserDestinations = ref([])
	const lastDestination = ref(null)

	function getLastDestination() {
		if(!import.meta.client) return null
		try { return localStorage.getItem(LAST_DESTINATION_KEY) } catch { return null }
	}

	function rememberDestination(id) {
		if(!import.meta.client) return
		try { localStorage.setItem(LAST_DESTINATION_KEY, id) } catch { /* storage bloqueado */ }
	}

	function buildDestinations(data) {
		const destinations = (data.workspaces || []).map((w) => ({
			id: `tenant:${ w.tenantId }`,
			type: 'tenant',
			tenantId: w.tenantId,
			name: w.name,
		}))
		if(data.isSuperAdmin && data.adminToken) {
			destinations.push({ id: 'admin', type: 'admin', name: t('workspace.admin') })
		}
		if(data.partner && data.partnerToken) {
			destinations.push({ id: 'partner', type: 'partner', name: t('workspace.partner') })
		}
		return destinations
	}

	async function goToDestination(destination) {
		if(!destination) {
			await router.push('/')
			return
		}
		rememberDestination(destination.id)
		if(destination.type === 'admin') {
			await router.push('/admin')
		} else if(destination.type === 'partner') {
			await navigateTo('/partner')
		} else {
			if(authStore.tenant?.id !== destination.tenantId) {
				await authStore.switchWorkspace(destination.tenantId)
			}
			await router.push('/')
		}
	}

	async function handleLogin() {
		error.value = false
		loading.value = true
		try {
			const data = await authStore.login(email.value, password.value)
			persistAuxiliarySessions(data, { adminAuthStore, partnerAuthStore })
			const destinations = buildDestinations(data)
			if(destinations.length > 1) {
				chooserDestinations.value = destinations
				lastDestination.value = getLastDestination()
				showChooser.value = true
			} else {
				await goToDestination(destinations[0] || null)
			}
		} catch(e) {
			error.value = true
		} finally {
			loading.value = false
		}
	}
</script>
```

## Detalles de estilo compartidos

```sass
.login-header   // centrado: logo (ancho fijo, color hsl(var(--primary))) + welcome (font-heading) + tagline (uppercase, muted-foreground, letter-spacing 1px)
.login-form     // column, gap 16px
.login-error    // padding 10px 12px, destructive con bg hsl(var(--destructive) / 0.1) y borde / 0.3
.password-wrapper
  .password-toggle  // absoluto a la derecha (right .625rem, translateY(-50%)), icono 16px, color muted-foreground → foreground en hover
  input             // padding-right: 2.5rem para no pisar el toggle
.remembered-card / .returning-card  // flex, avatar circular 44-48px con iniciales, info truncada con ellipsis
.not-me-btn       // sin fondo/borde, muted-foreground → primary o foreground en hover
```

## Variantes encontradas

| Proyecto | Usuario recurrente | Error por status | Multi-destino | Extra |
|---|---|---|---|---|
| Scarlett | no | genérico (banner) | sí (workspaces/admin/partner + remember last) | modo login/register con autoSlug del tenant + referral code |
| Jom | sí (avatar + nombre) | sí (401 / 5xx / resto) | no | hidden input para autofill, foco al password |
| Centurion | sí (card + "Bienvenido, {nombre}") | mensaje único | no | autofocus al password |
| SirDashboard | sí (botón "Continuar como {nombre}") | mensaje único | no | texto del botón cambia según estado |

## Cuándo usarlo

- Cualquier dashboard Nuxt con layout `auth.vue` — esta es la estructura canónica de login
- Usuario recurrente: priorizar la variante de Jom (recuerda el último usuario y enfoca el password) — es la que mejor UX tiene de las 4
- Error por status: solo cuando querés distinguir credenciales inválidas de errores del servidor; para el resto basta el banner genérico
- Selector de destino: solo si hay identidad unificada multi-tenant (varios workspaces o roles por cuenta)
- **No usarlo** para single-tenant sin "remember me" — la card de usuario recurrente agrega complejidad innecesaria

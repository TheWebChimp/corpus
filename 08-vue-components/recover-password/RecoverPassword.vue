<template>
	<div>
		<div class="recover-header mb-4">
			<h2 class="recover-welcome">{{ title }}</h2>
			<p class="recover-tagline">{{ $t('recover.subtitle') }}</p>
		</div>

		<div v-if="error" class="recover-error">
			{{ error }}
		</div>

		<form v-if="mode === 'request' && !sent" class="recover-form" @submit.prevent="submitRequest">
			<div class="form-field">
				<ui-label for="email">{{ $t('auth.email') }}</ui-label>
				<ui-input
					id="email"
					v-model="email"
					type="email"
					:placeholder="$t('auth.email')"
					required
					autocomplete="email"
				/>
			</div>

			<ui-button type="submit" class="w-full" :disabled="loading">
				{{ loading ? $t('common.loading') : $t('recover.submitRequest') }}
			</ui-button>
		</form>

		<div v-else-if="mode === 'request'" class="recover-sent">
			<p>{{ $t('recover.sent') }}</p>
			<button type="button" class="recover-link" @click="goLogin">
				{{ $t('auth.goToLogin') }}
			</button>
		</div>

		<form v-else-if="mode === 'change' && !success" class="recover-form" @submit.prevent="submitChange">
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

		<div v-else-if="mode === 'change'" class="recover-sent">
			<p>{{ $t('recover.success') }}</p>
			<button type="button" class="recover-link" @click="goLogin">
				{{ $t('auth.goToLogin') }}
			</button>
		</div>
	</div>
</template>

<script setup>
	import { ref } from 'vue'
	import PasswordField from './PasswordField.vue'

	const props = defineProps({
		mode: { type: String, default: 'request' }, // 'request' | 'change'
		requestEndpoint: { type: String, default: '/api/proxy/auth/forgot-password' },
		changeEndpoint: { type: String, default: '/api/proxy/auth/reset-password' },
		token: { type: String, default: '' },
	})

	const api = useApi()
	const router = useRouter()
	const { t } = useI18n()

	const email = ref('')
	const password = ref('')
	const confirm = ref('')
	const loading = ref(false)
	const error = ref('')
	const sent = ref(false)
	const success = ref(false)

	const title = computed(() => (props.mode === 'change' ? t('recover.changeTitle') : t('recover.title')))

	function goLogin() {
		router.push('/login')
	}

	async function submitRequest() {
		loading.value = true
		error.value = ''
		try {
			await api.post(props.requestEndpoint, { email: email.value })
			sent.value = true
		} catch (e) {
			error.value = t('recover.requestError')
		} finally {
			loading.value = false
		}
	}

	async function submitChange() {
		loading.value = true
		error.value = ''
		try {
			await api.post(props.changeEndpoint, { token: props.token, password: password.value })
			success.value = true
		} catch (e) {
			error.value = t('recover.changeError')
		} finally {
			loading.value = false
		}
	}
</script>

<style lang="sass" scoped>
	.recover-header
		text-align: center

	.recover-welcome
		font-family: var(--font-serif), serif
		font-size: 2rem
		font-weight: normal
		letter-spacing: -1px
		margin-bottom: 0

	.recover-tagline
		font-size: 0.75rem
		color: hsl(var(--muted-foreground))
		text-transform: uppercase
		letter-spacing: 1px

	.recover-form
		display: flex
		flex-direction: column
		gap: 16px

		.form-field
			display: flex
			flex-direction: column
			gap: 6px
			font-size: 0.875rem

	.recover-error
		padding: 10px 12px
		border-radius: 6px
		font-size: 0.875rem
		color: hsl(var(--destructive))
		background: hsl(var(--destructive) / 0.1)
		border: 1px solid hsl(var(--destructive) / 0.3)

	.recover-sent
		text-align: center
		padding: 1rem 0
		color: hsl(var(--foreground))

	.recover-link
		background: none
		border: none
		padding: 0
		cursor: pointer
		font-size: 0.875rem
		color: hsl(var(--primary))
		margin-top: 1rem

		&:hover
			text-decoration: underline
</style>

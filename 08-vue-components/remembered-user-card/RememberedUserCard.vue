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
		// { name?, email, avatarUrl? }
		user: { type: Object, required: true },
	});

	function initial(s) {
		return (s || '?').trim().charAt(0).toUpperCase();
	}
</script>

<style lang="sass" scoped>
	.remembered-card
		display: flex
		align-items: center
		gap: 12px
		padding: 12px 14px
		border-radius: 12px
		background: hsl(var(--muted) / 0.6)
		border: 1px solid hsl(var(--border))

	.remembered-avatar
		width: 44px
		height: 44px
		border-radius: 50%
		overflow: hidden
		flex: none
		background: linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary) / 0.6))
		display: flex
		align-items: center
		justify-content: center
		color: hsl(var(--primary-foreground))
		font-weight: 600

		img
			width: 100%
			height: 100%
			object-fit: cover

	.remembered-avatar-initial
		text-transform: uppercase

	.remembered-info
		display: flex
		flex-direction: column
		min-width: 0
		flex: 1

	.remembered-name
		font-weight: 600
		font-size: 0.95rem
		color: hsl(var(--foreground))
		overflow: hidden
		text-overflow: ellipsis
		white-space: nowrap

	.remembered-email
		font-size: 0.75rem
		color: hsl(var(--muted-foreground))
		overflow: hidden
		text-overflow: ellipsis
		white-space: nowrap
</style>

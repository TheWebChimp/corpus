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

<style lang="sass" scoped>
	.password-wrapper
		position: relative

		:deep(input)
			padding-right: 2.5rem

		.password-toggle
			position: absolute
			right: 0.625rem
			top: 50%
			transform: translateY(-50%)
			background: none
			border: none
			padding: 0
			cursor: pointer
			color: hsl(var(--muted-foreground))
			display: flex
			align-items: center

			&:hover
				color: hsl(var(--foreground))
</style>

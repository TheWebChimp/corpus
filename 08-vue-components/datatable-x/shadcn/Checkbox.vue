<template>
	<CheckboxRoot
		:checked="checked"
		:model-value="modelValue"
		:disabled="disabled"
		:class="cn(
      'peer h-4 w-4 shrink-0 rounded-sm border border-primary ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground',
      props.class
    )"
		@update:checked="emits('update:checked', $event)"
		@update:model-value="emits('update:modelValue', $event)"
	>
		<CheckboxIndicator class="flex items-center justify-center text-current">
			<svg v-if="modelValue === 'indeterminate'" class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
				<line x1="5" y1="12" x2="19" y2="12" />
			</svg>
			<svg v-else class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
				<polyline points="20 6 9 17 4 12" />
			</svg>
		</CheckboxIndicator>
	</CheckboxRoot>
</template>

<script setup>
	import { CheckboxRoot, CheckboxIndicator } from 'reka-ui';
	import { cn } from '~/lib/utils';

	const props = defineProps({
		checked: { type: Boolean, default: false },
		// API v-model de reka-ui (true | false | 'indeterminate'). Sin pasarla el
		// checkbox se queda no-controlado como antes (los usos con :checked no cambian).
		modelValue: { type: [ Boolean, String ], default: undefined },
		disabled: { type: Boolean, default: false },
		class: { type: String, default: '' },
	});

	const emits = defineEmits([ 'update:checked', 'update:modelValue' ]);
</script>

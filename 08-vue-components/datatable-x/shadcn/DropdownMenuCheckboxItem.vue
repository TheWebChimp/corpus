<template>
	<DropdownMenuCheckboxItem
		:model-value="modelValue"
		:disabled="disabled"
		:class="cn('relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50', props.class)"
		@update:model-value="emits('update:modelValue', $event)"
		@select="emits('select', $event)"
	>
		<span class="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
			<DropdownMenuItemIndicator>
				<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<polyline points="20 6 9 17 4 12" />
				</svg>
			</DropdownMenuItemIndicator>
		</span>
		<slot />
	</DropdownMenuCheckboxItem>
</template>

<script setup>
import { DropdownMenuCheckboxItem, DropdownMenuItemIndicator } from 'reka-ui'
import { cn } from '~/lib/utils'

const props = defineProps({
	modelValue: { type: [ Boolean, String ], default: false },
	disabled: { type: Boolean, default: false },
	class: { type: String, default: '' },
})

const emits = defineEmits([ 'update:modelValue', 'select' ])
</script>

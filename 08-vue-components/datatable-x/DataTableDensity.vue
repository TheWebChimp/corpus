<template>
	<ui-dropdown-menu>
		<ui-dropdown-menu-trigger as-child>
			<ui-button variant="outline" size="sm" class="h-8 gap-1">
				<component :is="iconFor[density]" :size="14" />
				<span class="hidden sm:inline">{{ DENSITY_LABELS[density] }}</span>
			</ui-button>
		</ui-dropdown-menu-trigger>
		<ui-dropdown-menu-content align="end">
			<ui-dropdown-menu-item v-for="d in DENSITIES" :key="d" @click="emit('change', d)">
				<component :is="iconFor[d]" :size="14" class="mr-2" />
				{{ DENSITY_LABELS[d] }}
			</ui-dropdown-menu-item>
		</ui-dropdown-menu-content>
	</ui-dropdown-menu>
</template>

<script setup>
import { Rows3, Rows2, Rows4 } from 'lucide-vue-next';
import { DENSITIES } from './lib/prefs.js';

defineProps({
	density: { type: String, required: true },
});
const emit = defineEmits([ 'change' ]);

const iconFor = { compact: Rows4, normal: Rows3, comfortable: Rows2 };
const DENSITY_LABELS = { compact: 'Compacta', normal: 'Normal', comfortable: 'Cómoda' };
</script>

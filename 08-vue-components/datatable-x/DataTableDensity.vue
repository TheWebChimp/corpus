<script setup>
import { Rows3, Rows2, Rows4 } from 'lucide-vue-next';
import { DENSITIES } from './lib/prefs.js';

defineProps({
	density: { type: String, required: true },
});
const emit = defineEmits(['change']);
const { t } = useI18n();

const iconFor = { compact: Rows4, normal: Rows3, comfortable: Rows2 };
</script>

<template>
	<ui-dropdown-menu>
		<ui-dropdown-menu-trigger as-child>
			<ui-button variant="outline" size="sm" class="h-8 gap-1">
				<component :is="iconFor[density]" :size="14" />
				<span class="hidden sm:inline">{{ t(`dataTable.density.${density}`) }}</span>
			</ui-button>
		</ui-dropdown-menu-trigger>
		<ui-dropdown-menu-content align="end">
			<ui-dropdown-menu-item v-for="d in DENSITIES" :key="d" @click="emit('change', d)">
				<component :is="iconFor[d]" :size="14" class="mr-2" />
				{{ t(`dataTable.density.${d}`) }}
			</ui-dropdown-menu-item>
		</ui-dropdown-menu-content>
	</ui-dropdown-menu>
</template>

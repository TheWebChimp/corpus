<template>
	<div class="dtx-toolbar">
		<div class="dtx-toolbar-left">
			<slot name="search" :table="table" />
			<slot name="toolbar-left" :table="table" />
			<slot name="filters" :table="table" />
		</div>
		<div class="dtx-toolbar-right">
			<slot name="toolbar-right" :table="table" />
			<data-table-density v-if="showDensity" :density="density" @change="emit('density-change', $event)" />
			<data-table-column-manager v-if="columnManager" :table="table" :reorderable="reorderable" />
			<slot name="export" :table="table" :rows="table.getFilteredRowModel().rows.map(r => r.original)" />
		</div>
	</div>
</template>

<script setup>
import DataTableDensity from './DataTableDensity.vue';
import DataTableColumnManager from './DataTableColumnManager.vue';

defineProps({
	table: { type: Object, required: true },
	density: { type: String, required: true },
	showDensity: { type: Boolean, default: false },
	columnManager: { type: Boolean, default: false },
	reorderable: { type: Boolean, default: false },
});
const emit = defineEmits([ 'density-change' ]);
</script>

<style scoped>
.dtx-toolbar {
	display: flex;
	align-items: center;
	gap: 0.5rem;
	flex-wrap: wrap;
}

.dtx-toolbar-left,
.dtx-toolbar-right {
	display: flex;
	align-items: center;
	gap: 0.5rem;
}

.dtx-toolbar-left {
	flex-wrap: wrap;
}

.dtx-toolbar-right {
	margin-left: auto;
}
</style>

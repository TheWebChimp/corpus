<template>
	<div class="dtx-header-cell-wrap">
		<div
			class="dtx-header-cell"
			:class="{ 'dtx-header-cell--sortable': header.column.getCanSort() }"
			@click="header.column.getToggleSortingHandler()?.($event)"
		>
			<flex-render :render="header.column.columnDef.header" :props="header.getContext()" />
			<component
				:is="sortIcon"
				v-if="header.column.getCanSort()"
				:size="14"
				class="dtx-sort-icon"
				:class="{ 'dtx-sort-icon--active': header.column.getIsSorted() }"
			/>
		</div>
		<div
			v-if="canResize"
			class="dtx-resize-handle"
			:class="{ 'dtx-resize-handle--active': header.column.getIsResizing() }"
			@mousedown="header.getResizeHandler()?.($event)"
			@touchstart="header.getResizeHandler()?.($event)"
			@click.stop
			@dblclick.stop="header.column.resetSize()"
		/>
	</div>
</template>

<script setup>
import { computed } from 'vue';
import { FlexRender } from '@tanstack/vue-table';
import { ArrowUp, ArrowDown, ChevronsUpDown } from 'lucide-vue-next';

const props = defineProps({
	header: { type: Object, required: true },
});

const sortIcon = computed(() => {
	const dir = props.header.column.getIsSorted();
	if(dir === 'asc') return ArrowUp;
	if(dir === 'desc') return ArrowDown;
	return ChevronsUpDown;
});

const canResize = computed(() => props.header.column.getCanResize());
</script>

<style scoped>
.dtx-header-cell-wrap {
	display: flex;
	align-items: center;
	position: relative;
	width: 100%;
}

.dtx-header-cell {
	display: flex;
	align-items: center;
	gap: 4px;
	flex: 1;
	min-width: 0;
	justify-content: space-between;
	padding-right: 14px;
}

.dtx-header-cell--sortable {
	cursor: pointer;
	user-select: none;
}

.dtx-sort-icon {
	color: hsl(var(--muted-foreground));
	opacity: 0.4;
	flex-shrink: 0;
}

.dtx-sort-icon--active {
	opacity: 1;
	color: hsl(var(--foreground));
}

.dtx-resize-handle {
	position: absolute;
	right: -8px;
	top: 0;
	height: 100%;
	width: 14px;
	cursor: col-resize;
	user-select: none;
	touch-action: none;
}

.dtx-resize-handle::after {
	content: '';
	position: absolute;
	right: 6px;
	top: 20%;
	height: 60%;
	width: 3px;
	border-radius: 2px;
	background: hsl(var(--border));
	transition: background 0.15s, width 0.15s;
}

.dtx-resize-handle:hover::after,
.dtx-resize-handle--active::after {
	background: hsl(var(--primary));
	width: 4px;
}
</style>

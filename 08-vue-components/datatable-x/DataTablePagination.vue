<template>
	<div v-if="total > 0" class="dtx-pagination">
		<span class="dtx-pagination-info">{{ range.from }}–{{ range.to }} de {{ total }}</span>

		<div class="dtx-pagination-size">
			<span class="dtx-pagination-label">Filas por página</span>
			<ui-select
				:model-value="String(state.pageSize)"
				@update:model-value="table.setPageSize(Number($event))"
			>
				<ui-select-trigger class="h-7 w-[70px]">
					<ui-select-value />
				</ui-select-trigger>
				<ui-select-content>
					<ui-select-item v-for="size in pageSizes" :key="size" :value="String(size)">{{ size }}</ui-select-item>
				</ui-select-content>
			</ui-select>
		</div>

		<div v-if="pageCount > 1" class="dtx-pagination-controls">
			<button type="button" class="dtx-page-btn" aria-label="Primera página" :disabled="!table.getCanPreviousPage()" @click="table.setPageIndex(0)"><chevrons-left :size="14" /></button>
			<button type="button" class="dtx-page-btn" aria-label="Página anterior" :disabled="!table.getCanPreviousPage()" @click="table.previousPage()"><chevron-left :size="14" /></button>
			<template v-for="(p, i) in pageNumbers" :key="i">
				<span v-if="p === '...'" class="dtx-page-ellipsis">…</span>
				<button
					v-else
					type="button"
					class="dtx-page-btn dtx-page-number"
					:class="{ 'dtx-page-btn--active': p === state.pageIndex + 1 }"
					@click="table.setPageIndex(p - 1)"
				>{{ p }}</button>
			</template>
			<button type="button" class="dtx-page-btn" aria-label="Página siguiente" :disabled="!table.getCanNextPage()" @click="table.nextPage()"><chevron-right :size="14" /></button>
			<button type="button" class="dtx-page-btn" aria-label="Última página" :disabled="!table.getCanNextPage()" @click="table.setPageIndex(pageCount - 1)"><chevrons-right :size="14" /></button>
		</div>

		<div v-if="showPageInput && pageCount > 1" class="dtx-pagination-goto">
			<span class="dtx-pagination-label">Ir a página</span>
			<input
				v-model="pageInput"
				class="dtx-page-input"
				inputmode="numeric"
				@keyup.enter="applyPageInput"
				@blur="applyPageInput"
			/>
		</div>
	</div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-vue-next';
import { getPageNumbers, clampPageInput, getShowingRange } from './lib/pagination-utils.js';

const props = defineProps({
	table: { type: Object, required: true },
	pageSizes: { type: Array, default: () => [ 10, 25, 50, 100 ] },
	showPageInput: { type: Boolean, default: true },
});

const pageInput = ref('');

const state = computed(() => props.table.getState().pagination);
const pageCount = computed(() => props.table.getPageCount());
const total = computed(() => props.table.getRowCount());
const range = computed(() => getShowingRange(state.value.pageIndex, state.value.pageSize, total.value));
const pageNumbers = computed(() => getPageNumbers(pageCount.value, state.value.pageIndex));

function applyPageInput() {
	const idx = clampPageInput(pageInput.value, pageCount.value);
	if(idx != null) props.table.setPageIndex(idx);
	pageInput.value = '';
}
</script>

<style scoped>
.dtx-pagination {
	display: flex;
	align-items: center;
	gap: 1rem;
	flex-wrap: wrap;
}

.dtx-pagination-info,
.dtx-pagination-label {
	font-size: 0.75rem;
	color: hsl(var(--muted-foreground));
}

.dtx-pagination-size,
.dtx-pagination-goto {
	display: flex;
	align-items: center;
	gap: 0.5rem;
}

.dtx-pagination-controls {
	display: flex;
	align-items: center;
	gap: 0.25rem;
	margin-left: auto;
}

.dtx-page-btn {
	width: 28px;
	height: 28px;
	border: 1px solid hsl(var(--border));
	border-radius: 5px;
	background: hsl(var(--background));
	color: hsl(var(--foreground));
	font-size: 0.8125rem;
	cursor: pointer;
	display: flex;
	align-items: center;
	justify-content: center;
}

.dtx-page-btn:hover:not(:disabled) {
	background: hsl(var(--accent));
}

.dtx-page-btn:disabled {
	opacity: 0.4;
	cursor: not-allowed;
}

.dtx-page-number {
	width: auto;
	min-width: 28px;
	padding: 0 6px;
}

.dtx-page-btn--active,
.dtx-page-btn--active:hover:not(:disabled) {
	background: hsl(var(--primary));
	color: hsl(var(--primary-foreground));
	border-color: hsl(var(--primary));
}

.dtx-page-ellipsis {
	font-size: 0.75rem;
	color: hsl(var(--muted-foreground));
	padding: 0 2px;
	display: flex;
	align-items: center;
}

.dtx-page-input {
	width: 48px;
	height: 28px;
	text-align: center;
	border: 1px solid hsl(var(--input));
	border-radius: 5px;
	background: hsl(var(--background));
	color: hsl(var(--foreground));
	font-size: 0.8125rem;
	outline: none;
}

.dtx-page-input:focus {
	border-color: hsl(var(--ring));
}
</style>

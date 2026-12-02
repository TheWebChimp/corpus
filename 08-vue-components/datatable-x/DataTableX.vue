<template>
	<div
		ref="rootEl"
		class="dtx-root"
		:class="[`dtx--density-${ density }`, fillHeight ? 'dtx-root--fill' : '']"
		:style="fillHeight ? { height: `${ fillHeight }px` } : null"
	>
		<data-table-toolbar
			v-if="searchable || showDensity || columnManager || $slots.filters || $slots.export || $slots['toolbar-left'] || $slots['toolbar-right']"
			:table="table"
			:density="density"
			:show-density="showDensity"
			:column-manager="columnManager"
			:reorderable="reorderable"
			@density-change="setDensity"
		>
			<template #search>
				<div v-if="searchable" class="dtx-search">
					<search :size="14" class="dtx-search-icon" />
					<input
						:value="searchValue"
						:placeholder="searchPlaceholder || 'Buscar…'"
						class="dtx-search-input"
						@input="onSearchInput($event.target.value)"
					/>
				</div>
			</template>
			<template v-for="name in ['filters', 'export', 'toolbar-left', 'toolbar-right']" #[name]="slotProps">
				<slot :name="name" v-bind="slotProps" />
			</template>
		</data-table-toolbar>

		<!--
			fill (default): la tabla ocupa el alto que queda hasta el borde inferior de .app-content
			y scrollea su propio cuerpo (header sticky dentro, toolbar y paginación siempre a la
			vista). Pedido explícito: excepción a la regla scroll-propio solo para este componente.
			Sin fill (o en mobile) vuelve al modelo anterior: crece con la página, el header sticky
			se resuelve contra .app-content (overflow: clip) o, con stickyHeader=false, el wrapper
			scrollea solo en horizontal.
		-->
		<div class="dtx-wrapper" :class="wrapperClass">
			<ui-table container-class="" :class="resizable ? 'dtx-table--fixed' : ''">
				<ui-table-header>
					<template v-for="hg in table.getHeaderGroups()" :key="hg.id">
						<vue-draggable
							v-if="reorderable"
							:model-value="fullHeaderOrder"
							tag="tr"
							handle=".dtx-drag-handle"
							filter=".dtx-th-fixed"
							:animation="180"
							@update:model-value="onHeaderReorder($event)"
						>
							<ui-table-head
								v-for="id in fullHeaderOrder"
								:key="id"
								:class="[alignClass(colMeta(id)?.align), SPECIAL_COL_IDS.includes(id) ? 'dtx-th-fixed' : ''].join(' ')"
								:style="colStyle(table.getColumn(id))"
							>
								<ui-checkbox
									v-if="id === SELECT_COL_ID"
									:model-value="table.getIsAllPageRowsSelected() ? true : (table.getIsSomePageRowsSelected() ? 'indeterminate' : false)"
									@update:model-value="table.toggleAllPageRowsSelected(!!$event)"
									@click.stop
								/>
								<template v-else-if="id === EXPAND_COL_ID" />
								<div v-else class="dtx-header-draggable">
									<grip-vertical :size="12" class="dtx-drag-handle" />
									<slot
										v-if="colMeta(id)?.slotHeader && $slots[colMeta(id).slotHeader]"
										:name="colMeta(id).slotHeader"
										:column="table.getColumn(id)"
									/>
									<data-table-header-cell v-else :header="headerById(hg, id)" />
								</div>
							</ui-table-head>
						</vue-draggable>
						<ui-table-row v-else>
							<ui-table-head
								v-for="header in hg.headers"
								:key="header.id"
								:class="alignClass(header.column.columnDef.meta?.align)"
								:style="colStyle(header.column)"
							>
								<template v-if="!header.isPlaceholder">
									<ui-checkbox
										v-if="header.column.id === SELECT_COL_ID"
										:model-value="table.getIsAllPageRowsSelected() ? true : (table.getIsSomePageRowsSelected() ? 'indeterminate' : false)"
										@update:model-value="table.toggleAllPageRowsSelected(!!$event)"
										@click.stop
									/>
									<slot
										v-else-if="header.column.columnDef.meta?.slotHeader && $slots[header.column.columnDef.meta.slotHeader]"
										:name="header.column.columnDef.meta.slotHeader"
										:column="header.column"
									/>
									<data-table-header-cell v-else :header="header" />
								</template>
							</ui-table-head>
						</ui-table-row>
					</template>
				</ui-table-header>
				<ui-table-body>
					<template v-if="loading">
						<ui-table-row>
							<ui-table-cell :colspan="table.getVisibleLeafColumns().length" class="h-24">
								<div class="flex items-center justify-center text-muted-foreground">
									<loader2 :size="20" class="animate-spin" />
								</div>
							</ui-table-cell>
						</ui-table-row>
					</template>
					<template v-else-if="table.getRowModel().rows.length">
						<template v-for="row in table.getRowModel().rows" :key="row.id">
							<ui-table-row
								:class="['dtx-row', row.getIsSelected() ? 'dtx-row--selected' : '', hasRowClick ? 'cursor-pointer' : ''].join(' ')"
								@click="emit('row-click', row.original)"
							>
								<ui-table-cell
									v-for="cell in row.getVisibleCells()"
									:key="cell.id"
									:class="alignClass(cell.column.columnDef.meta?.align)"
									:style="colStyle(cell.column)"
								>
									<button
										v-if="cell.column.id === EXPAND_COL_ID"
										type="button"
										class="dtx-expand-btn"
										:style="{ marginLeft: `${ row.depth * 16 }px` }"
										:disabled="!row.getCanExpand()"
										@click.stop="row.toggleExpanded()"
									>
										<component :is="row.getIsExpanded() ? ChevronDown : ChevronRight" :size="14" />
									</button>
									<ui-checkbox
										v-else-if="cell.column.id === SELECT_COL_ID"
										:model-value="row.getIsSelected()"
										:disabled="!row.getCanSelect()"
										@update:model-value="row.toggleSelected(!!$event)"
										@click.stop
									/>
									<slot
										v-else-if="cell.column.columnDef.meta?.slotCell && $slots[cell.column.columnDef.meta.slotCell]"
										:name="cell.column.columnDef.meta.slotCell"
										:row="row.original"
										:value="cell.getValue()"
										:cell="cell"
									/>
									<flex-render
										v-else-if="cell.column.columnDef.cell"
										:render="cell.column.columnDef.cell"
										:props="cell.getContext()"
									/>
									<template v-else>{{ cell.getValue() }}</template>
								</ui-table-cell>
							</ui-table-row>
							<ui-table-row
								v-if="row.getIsExpanded() && $slots.expanded && !row.subRows.length"
								:key="`${ row.id }-expanded`"
								class="dtx-expanded-row"
							>
								<ui-table-cell :colspan="row.getVisibleCells().length">
									<slot name="expanded" :row="row.original" />
								</ui-table-cell>
							</ui-table-row>
						</template>
					</template>
					<template v-else>
						<ui-table-row>
							<ui-table-cell :colspan="table.getVisibleLeafColumns().length" class="h-24 text-center text-muted-foreground">
								<slot name="empty">Sin resultados</slot>
							</ui-table-cell>
						</ui-table-row>
					</template>
				</ui-table-body>
			</ui-table>
		</div>

		<data-table-pagination
			:table="table"
			:page-sizes="pageSizes"
			:show-page-input="showPageInput"
		/>
	</div>
</template>

<script setup>
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, nextTick } from 'vue';
import { FlexRender } from '@tanstack/vue-table';
import { VueDraggable } from 'vue-draggable-plus';
import { ChevronRight, ChevronDown, GripVertical, Loader2, Search } from 'lucide-vue-next';
import { useDataTableX } from './useDataTableX.js';
import { SELECT_COL_ID, EXPAND_COL_ID, SPECIAL_COL_IDS, mergeSubsetOrder } from './lib/column-model.js';
// Sub-componentes importados explícitamente: el index.js solo exporta DataTableX, así que
// no se auto-registran (y no chocan con components/data-table-pagination.vue).
import DataTableHeaderCell from './DataTableHeaderCell.vue';
import DataTableToolbar from './DataTableToolbar.vue';
import DataTablePagination from './DataTablePagination.vue';

const props = defineProps({
	columns: { type: Array, required: true },
	data: { type: Array, required: true },
	storageKey: { type: String, default: null },
	loading: { type: Boolean, default: false },
	manualPagination: { type: Boolean, default: false },
	manualSorting: { type: Boolean, default: false },
	manualFiltering: { type: Boolean, default: false },
	rowCount: { type: Number, default: null },
	getRowId: { type: Function, default: null },
	getSubRows: { type: Function, default: null },
	selectable: { type: Boolean, default: false },
	stickyHeader: { type: Boolean, default: true },
	// Ocupa el alto disponible de .app-content y scrollea el cuerpo de la tabla.
	// false = la tabla crece con la página (tablas secundarias dentro de cards, etc.).
	fill: { type: Boolean, default: true },
	fillMinHeight: { type: Number, default: 360 },
	density: { type: String, default: 'normal' },
	showDensity: { type: Boolean, default: false },
	columnManager: { type: Boolean, default: false },
	reorderable: { type: Boolean, default: false },
	resizable: { type: Boolean, default: false },
	expandable: { type: Boolean, default: false },
	pageSizes: { type: Array, default: () => [ 10, 25, 50, 100 ] },
	pageSize: { type: Number, default: 10 },
	showPageInput: { type: Boolean, default: true },
	// Buscador global en el toolbar. En modo manualFiltering solo emite
	// update:globalFilter y el padre filtra en el servidor.
	searchable: { type: Boolean, default: false },
	searchPlaceholder: { type: String, default: null },
});

const emit = defineEmits([
	'row-click', 'update:rowSelection', 'update:pagination',
	'update:sorting', 'update:globalFilter', 'update:expanded',
]);

const { table, density, setDensity } = useDataTableX(props, emit);

const instance = getCurrentInstance();
const hasRowClick = computed(() => !!instance.vnode.props?.onRowClick);

function alignClass(align) {
	if(align === 'center') return 'text-center';
	if(align === 'right') return 'text-right';
	return 'text-left';
}

const fullHeaderOrder = computed(() => table.getVisibleLeafColumns().map(c => c.id));
function onHeaderReorder(ids) {
	// El header solo ve columnas visibles: se mezcla con el orden completo para que las
	// ocultas no salten al final al volver a mostrarse. Las especiales siempre al frente.
	const allIds = table.getAllLeafColumns().map(c => c.id);
	const specials = allIds.filter(id => SPECIAL_COL_IDS.includes(id));
	const users = allIds.filter(id => !SPECIAL_COL_IDS.includes(id));
	const movedUsers = ids.filter(id => !SPECIAL_COL_IDS.includes(id));
	table.setColumnOrder([ ...specials, ...mergeSubsetOrder(users, movedUsers) ]);
}

const searchValue = computed(() => table.getState().globalFilter ?? '');
function onSearchInput(value) {
	table.setGlobalFilter(value);
}

defineExpose({ table });

// --- fill: alto = lo que queda de .app-content desde el tope de la tabla, descontando el
// contenido que haya debajo (padding de cards, botones) para que todo quepa sin scroll de página.
const rootEl = ref(null);
const fillHeight = ref(null);
let scroller = null;
let ro = null;
const mobileMq = typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)') : null;

function measure() {
	const el = rootEl.value;
	if(!props.fill || !el || !scroller || mobileMq?.matches) {
		fillHeight.value = null;
		return;
	}
	const sc = scroller.getBoundingClientRect();
	const r = el.getBoundingClientRect();
	const top = r.top - sc.top + scroller.scrollTop;
	const padBottom = parseFloat(getComputedStyle(scroller).paddingBottom) || 0;
	// Lo que hay debajo de la tabla dentro del page (no scrollHeight: con contenido corto
	// se topa al alto del scroller y el cálculo se vuelve circular).
	let page = el;
	while(page.parentElement && page.parentElement !== scroller) page = page.parentElement;
	const below = Math.max(0, page.getBoundingClientRect().bottom - r.bottom);
	const h = Math.floor(scroller.clientHeight - top - padBottom - below);
	const next = Math.max(props.fillMinHeight, h);
	if(next !== fillHeight.value) fillHeight.value = next;
}

let raf = 0;
function scheduleMeasure() {
	cancelAnimationFrame(raf);
	raf = requestAnimationFrame(measure);
}

onMounted(async () => {
	if(!props.fill) return;
	await nextTick();
	scroller = rootEl.value?.closest('.app-content') ?? null;
	if(!scroller) return;
	measure();
	ro = new ResizeObserver(scheduleMeasure);
	ro.observe(scroller);
	// El contenido de la página (filtros arriba, cosas abajo) cambia el espacio disponible.
	for(const child of scroller.children) ro.observe(child);
	mobileMq?.addEventListener('change', scheduleMeasure);
});

onBeforeUnmount(() => {
	ro?.disconnect();
	cancelAnimationFrame(raf);
	mobileMq?.removeEventListener('change', scheduleMeasure);
});

const wrapperClass = computed(() => {
	if(fillHeight.value) return [ 'dtx-wrapper--fill', props.stickyHeader ? 'dtx-wrapper--fill-sticky' : '' ];
	return props.stickyHeader ? 'dtx-wrapper--sticky' : 'dtx-wrapper--scroll-x';
});
function headerById(headerGroup, id) {
	return headerGroup.headers.find(h => h.column.id === id);
}
function colMeta(id) {
	return table.getColumn(id)?.columnDef.meta;
}
function colStyle(column) {
	if(!props.resizable || SPECIAL_COL_IDS.includes(column.id)) return {};
	const size = column.getSize();
	return size ? { width: `${ size }px`, minWidth: `${ size }px` } : {};
}
</script>

<style scoped>
.dtx-root {
	display: flex;
	flex-direction: column;
	gap: 0.75rem;
	min-width: 0;
}

.dtx-search {
	position: relative;
	width: 280px;
	max-width: 100%;
}

@media (max-width: 767px) {
	.dtx-search {
		width: 100%;
	}
}

.dtx-search-icon {
	position: absolute;
	left: 10px;
	top: 50%;
	transform: translateY(-50%);
	color: hsl(var(--muted-foreground));
	pointer-events: none;
}

.dtx-search-input {
	width: 100%;
	padding: 6px 12px 6px 32px;
	border: 1px solid hsl(var(--input));
	border-radius: 6px;
	background: hsl(var(--background));
	color: hsl(var(--foreground));
	font-size: 0.8125rem;
	outline: none;
}

.dtx-search-input::placeholder {
	color: hsl(var(--muted-foreground));
}

.dtx-search-input:focus {
	border-color: hsl(var(--ring));
}

.dtx-wrapper {
	border: 1px solid hsl(var(--border));
	border-radius: 0.5rem;
	background: hsl(var(--card));
}

/* clip recorta sin crear contenedor de scroll: el sticky se resuelve contra .app-content. */
.dtx-wrapper--sticky {
	overflow: clip;
}

.dtx-wrapper--sticky :deep(thead th) {
	position: sticky;
	top: 0;
	z-index: 2;
	background: hsl(var(--card));
	box-shadow: inset 0 -1px 0 0 hsl(var(--border));
}

/* fill: la raíz tiene alto fijo; toolbar y paginación fijos, el cuerpo scrollea. */
.dtx-root--fill > :not(.dtx-wrapper) {
	flex-shrink: 0;
}

.dtx-wrapper--fill {
	flex: 1 1 auto;
	min-height: 0;
	overflow: auto;
}

.dtx-wrapper--fill-sticky :deep(thead th) {
	position: sticky;
	top: 0;
	z-index: 2;
	background: hsl(var(--card));
	box-shadow: inset 0 -1px 0 0 hsl(var(--border));
}

/* Solo horizontal (tablas anchas). No hay altura fija, así que nunca scrollea en vertical. */
.dtx-wrapper--scroll-x {
	overflow-x: auto;
}

:deep(table).dtx-table--fixed {
	table-layout: fixed;
	width: max-content;
	min-width: 100%;
}

.dtx-row--selected {
	background: hsl(var(--accent));
}

.dtx-expand-btn {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 20px;
	height: 20px;
	border: none;
	background: transparent;
	color: hsl(var(--muted-foreground));
	cursor: pointer;
	border-radius: 4px;
}

.dtx-expand-btn:hover:not(:disabled) {
	background: hsl(var(--accent));
	color: hsl(var(--foreground));
}

.dtx-expand-btn:disabled {
	opacity: 0.3;
	cursor: default;
}

.dtx-expanded-row :deep(td) {
	background: hsl(var(--muted) / 0.3);
}

/* Densidad: solo cambia padding vertical + tamaño de letra */
.dtx--density-compact :deep(td),
.dtx--density-compact :deep(th) {
	padding-top: 4px;
	padding-bottom: 4px;
	font-size: 0.8125rem;
}

.dtx--density-compact :deep(th) {
	height: 2rem;
}

.dtx--density-normal :deep(td),
.dtx--density-normal :deep(th) {
	padding-top: 8px;
	padding-bottom: 8px;
}

.dtx--density-comfortable :deep(td),
.dtx--density-comfortable :deep(th) {
	padding-top: 12px;
	padding-bottom: 12px;
}

.dtx-header-draggable {
	display: flex;
	align-items: center;
	gap: 4px;
}

.dtx-drag-handle {
	color: hsl(var(--muted-foreground));
	opacity: 0;
	cursor: grab;
	flex-shrink: 0;
}

:deep(th):hover .dtx-drag-handle {
	opacity: 0.6;
}
</style>

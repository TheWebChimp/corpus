// useDataTableX.js
import { ref, computed, watch } from 'vue';
import {
	getCoreRowModel,
	getSortedRowModel,
	getFilteredRowModel,
	getPaginationRowModel,
	getExpandedRowModel,
	useVueTable,
} from '@tanstack/vue-table';
import { buildColumnDefs, userColumnIds, SPECIAL_COL_IDS, orderWithSpecialsFirst } from './lib/column-model.js';
import { useDataTablePrefs } from './useDataTablePrefs.js';
import { DENSITIES } from './lib/prefs.js';

export function useDataTableX(props, emit) {
	const columnDefs = computed(() =>
		buildColumnDefs(props.columns, {
			selectable: props.selectable,
			expandable: props.expandable || typeof props.getSubRows === 'function',
			resizable: props.resizable,
		}),
	);

	const validColumnIds = computed(() => userColumnIds(columnDefs.value));
	const prefs = useDataTablePrefs(props.storageKey, validColumnIds);
	const initial = prefs.loadInitial();

	// State refs (hydrated from prefs where available)
	const rowSelection = ref({});
	const sorting = ref([]);
	const globalFilter = ref('');
	const expanded = ref({});
	const columnVisibility = ref(initial.columnVisibility || {});
	const specialColIds = columnDefs.value.filter(d => SPECIAL_COL_IDS.includes(d.id)).map(d => d.id);
	const columnOrder = ref(orderWithSpecialsFirst(initial.columnOrder, specialColIds));
	const columnSizing = ref(initial.columnSizing || {});
	const density = ref(initial.density || props.density);
	const pagination = ref({ pageIndex: 0, pageSize: initial.pageSize || props.pageSize });

	function snapshot() {
		return {
			columnOrder: columnOrder.value,
			columnVisibility: columnVisibility.value,
			columnSizing: columnSizing.value,
			density: density.value,
			pageSize: pagination.value.pageSize,
		};
	}
	// Persist whenever any persisted slice changes.
	watch([columnOrder, columnVisibility, columnSizing, density, () => pagination.value.pageSize],
		() => prefs.persist(snapshot()), { deep: true });

	function setDensity(value) {
		if (DENSITIES.includes(value)) density.value = value;
	}

	const manualPagination = computed(() => !!props.manualPagination);

	if (import.meta.dev && props.manualPagination && props.rowCount == null) {
		console.warn('[DataTableX] manualPagination is set but rowCount is null — pagination will fall back to client-side counts.');
	}

	const manualSorting = computed(() => !!props.manualSorting);
	const manualFiltering = computed(() => !!props.manualFiltering);

	const table = useVueTable({
		get data() { return props.data; },
		get columns() { return columnDefs.value; },
		getRowId: props.getRowId || undefined,
		getSubRows: props.getSubRows || undefined,
		getRowCanExpand: (row) => row.subRows.length > 0 || props.expandable,
		enableRowSelection: props.selectable,
		enableColumnResizing: props.resizable,
		columnResizeMode: 'onChange',
		manualPagination: manualPagination.value,
		manualSorting: manualSorting.value,
		manualFiltering: manualFiltering.value,
		get rowCount() { return props.rowCount != null ? props.rowCount : undefined; },
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: manualSorting.value ? undefined : getSortedRowModel(),
		getFilteredRowModel: manualFiltering.value ? undefined : getFilteredRowModel(),
		getPaginationRowModel: manualPagination.value ? undefined : getPaginationRowModel(),
		getExpandedRowModel: getExpandedRowModel(),
		state: {
			get rowSelection() { return rowSelection.value; },
			get sorting() { return sorting.value; },
			get globalFilter() { return globalFilter.value; },
			get expanded() { return expanded.value; },
			get columnVisibility() { return columnVisibility.value; },
			get columnOrder() { return columnOrder.value; },
			get columnSizing() { return columnSizing.value; },
			get pagination() { return pagination.value; },
		},
		onRowSelectionChange: (u) => {
			rowSelection.value = typeof u === 'function' ? u(rowSelection.value) : u;
			emit('update:rowSelection', table.getSelectedRowModel().rows.map(r => r.original));
		},
		onSortingChange: (u) => {
			sorting.value = typeof u === 'function' ? u(sorting.value) : u;
			emit('update:sorting', sorting.value);
		},
		onGlobalFilterChange: (u) => {
			globalFilter.value = typeof u === 'function' ? u(globalFilter.value) : u;
			emit('update:globalFilter', globalFilter.value);
		},
		onExpandedChange: (u) => {
			expanded.value = typeof u === 'function' ? u(expanded.value) : u;
			emit('update:expanded', expanded.value);
		},
		onColumnVisibilityChange: (u) => { columnVisibility.value = typeof u === 'function' ? u(columnVisibility.value) : u; },
		onColumnOrderChange: (u) => { columnOrder.value = typeof u === 'function' ? u(columnOrder.value) : u; },
		onColumnSizingChange: (u) => { columnSizing.value = typeof u === 'function' ? u(columnSizing.value) : u; },
		onPaginationChange: (u) => {
			pagination.value = typeof u === 'function' ? u(pagination.value) : u;
			emit('update:pagination', pagination.value);
		},
	});

	return { table, density, setDensity, columnDefs };
}

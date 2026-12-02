export const SELECT_COL_ID = '__select__';
export const EXPAND_COL_ID = '__expand__';
export const SPECIAL_COL_IDS = [SELECT_COL_ID, EXPAND_COL_ID];

function specialDef(id) {
	return {
		id,
		enableSorting: false,
		enableHiding: false,
		enableResizing: false,
		size: id === SELECT_COL_ID ? 44 : 40,
		meta: { align: 'center', special: true, slotCell: null, slotHeader: null },
	};
}

export function buildColumnDefs(columns, opts = {}) {
	const { selectable = false, expandable = false, resizable = false } = opts;
	const defs = [];

	if (selectable) defs.push(specialDef(SELECT_COL_ID));
	if (expandable) defs.push(specialDef(EXPAND_COL_ID));

	for (const col of columns) {
		const id = resolveColumnId(col);
		const hasAccessor = col.accessorKey != null || typeof col.accessorFn === 'function';
		// `sortable` es la API declarativa; `enableSorting` es la de tanstack (la que usaban
		// las columnas de UiDataTable). Cualquiera de las dos gana sobre el default.
		const explicitSort = col.sortable != null ? col.sortable : col.enableSorting;
		const sortable = explicitSort != null ? !!explicitSort : hasAccessor;
		const def = {
			id,
			header: col.header,
			enableSorting: sortable,
			enableHiding: col.enableHiding != null ? !!col.enableHiding : true,
			enableResizing: col.enableResizing != null ? !!col.enableResizing : !!resizable,
			size: col.size,
			minSize: col.minSize,
			maxSize: col.maxSize,
			meta: {
				...(col.meta || {}),
				align: col.align || 'left',
				label: col.label,
				slotCell: `cell-${id}`,
				slotHeader: `header-${id}`,
				special: false,
			},
		};
		if (col.accessorKey != null) def.accessorKey = col.accessorKey;
		if (typeof col.accessorFn === 'function') def.accessorFn = col.accessorFn;
		if (col.cell != null) def.cell = col.cell;
		for (const k of PASSTHROUGH_KEYS) {
			if (col[k] !== undefined) def[k] = col[k];
		}
		defs.push(def);
	}

	return defs;
}

const PASSTHROUGH_KEYS = ['sortingFn', 'sortUndefined', 'sortDescFirst', 'filterFn', 'enableGlobalFilter'];

// Igual que tanstack: id explícito > accessorKey (con '.' → '_') > header string.
function resolveColumnId(col) {
	if (col.id != null) return col.id;
	if (typeof col.accessorKey === 'string') return col.accessorKey.replaceAll('.', '_');
	if (typeof col.header === 'string') return col.header;
	return undefined;
}

// Texto legible de una columna tanstack para listas (gestor de columnas).
// meta.label > header string > header función que regresa string > id.
export function columnLabel(column) {
	if (!column) return '';
	const def = column.columnDef || {};
	if (def.meta?.label) return def.meta.label;
	const h = def.header;
	if (typeof h === 'string' && h) return h;
	if (typeof h === 'function') {
		try {
			const out = h({ column });
			if (typeof out === 'string' && out) return out;
		} catch {
			// header que necesita contexto completo — caemos al id
		}
	}
	return column.id;
}

// Reordena un subconjunto de columnas (las visibles en el header, o las ocultables del
// gestor) sin mover a las que no están en él: los huecos que ocupaba el subconjunto en el
// orden completo se rellenan, en orden, con el nuevo orden del subconjunto.
export function mergeSubsetOrder(fullOrder, subsetNewOrder) {
	const subset = subsetNewOrder.filter(id => fullOrder.includes(id));
	const inSubset = new Set(subset);
	let i = 0;
	return fullOrder.map(id => (inSubset.has(id) ? subset[i++] : id));
}

export function userColumnIds(defs) {
	return defs.filter(d => !SPECIAL_COL_IDS.includes(d.id)).map(d => d.id);
}

export function orderWithSpecialsFirst(userOrder, specialIds) {
	if (!userOrder || !userOrder.length) return [];
	return [...specialIds, ...userOrder];
}

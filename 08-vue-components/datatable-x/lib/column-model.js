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
		const hasAccessor = col.accessorKey != null || typeof col.accessorFn === 'function';
		const sortable = col.sortable != null ? !!col.sortable : hasAccessor;
		const def = {
			id: col.id,
			header: col.header,
			enableSorting: sortable,
			enableHiding: col.enableHiding != null ? !!col.enableHiding : true,
			enableResizing: col.enableResizing != null ? !!col.enableResizing : !!resizable,
			size: col.size,
			minSize: col.minSize,
			maxSize: col.maxSize,
			meta: {
				align: col.align || 'left',
				slotCell: `cell-${col.id}`,
				slotHeader: `header-${col.id}`,
				special: false,
			},
		};
		if (col.accessorKey != null) def.accessorKey = col.accessorKey;
		if (typeof col.accessorFn === 'function') def.accessorFn = col.accessorFn;
		if (col.cell != null) def.cell = col.cell;
		defs.push(def);
	}

	return defs;
}

export function userColumnIds(defs) {
	return defs.filter(d => !SPECIAL_COL_IDS.includes(d.id)).map(d => d.id);
}

export function orderWithSpecialsFirst(userOrder, specialIds) {
	if (!userOrder || !userOrder.length) return [];
	return [...specialIds, ...userOrder];
}

import { describe, test, expect } from 'vitest';
import { buildColumnDefs, userColumnIds, orderWithSpecialsFirst, SELECT_COL_ID, EXPAND_COL_ID } from '../lib/column-model.js';

const cols = [
	{ id: 'name', accessorKey: 'name', header: 'Nombre' },
	{ id: 'status', accessorKey: 'status', header: 'Estado', sortable: false, align: 'center' },
];

describe('buildColumnDefs', () => {
	test('maps declarative columns to tanstack defs with defaults', () => {
		const defs = buildColumnDefs(cols, {});
		expect(defs).toHaveLength(2);
		expect(defs[0]).toMatchObject({
			id: 'name',
			accessorKey: 'name',
			enableSorting: true,
			enableHiding: true,
			meta: { align: 'left', slotCell: 'cell-name', slotHeader: 'header-name', special: false },
		});
	});

	test('sortable:false disables sorting; align is carried', () => {
		const defs = buildColumnDefs(cols, {});
		expect(defs[1].enableSorting).toBe(false);
		expect(defs[1].meta.align).toBe('center');
	});

	test('a column without accessorKey/accessorFn is not sortable by default', () => {
		const defs = buildColumnDefs([{ id: 'actions', header: '' }], {});
		expect(defs[0].enableSorting).toBe(false);
	});

	test('selectable prepends the special select column, non-sortable/non-hideable', () => {
		const defs = buildColumnDefs(cols, { selectable: true });
		expect(defs[0].id).toBe(SELECT_COL_ID);
		expect(defs[0].meta.special).toBe(true);
		expect(defs[0].enableSorting).toBe(false);
		expect(defs[0].enableHiding).toBe(false);
	});

	test('expandable prepends the expand column after select', () => {
		const defs = buildColumnDefs(cols, { selectable: true, expandable: true });
		expect(defs.map(d => d.id).slice(0, 2)).toEqual([SELECT_COL_ID, EXPAND_COL_ID]);
	});

	test('resizable:true sets enableResizing on user cols but not special', () => {
		const defs = buildColumnDefs(cols, { selectable: true, resizable: true });
		expect(defs[0].enableResizing).toBe(false); // select
		expect(defs[1].enableResizing).toBe(true);  // name
	});

	test('explicit column.enableResizing false wins over resizable:true', () => {
		const defs = buildColumnDefs([{ id: 'name', accessorKey: 'name', enableResizing: false }], { resizable: true });
		expect(defs[0].enableResizing).toBe(false);
	});

	test('size/minSize/maxSize passthrough with defaults', () => {
		const defs = buildColumnDefs([{ id: 'name', accessorKey: 'name', size: 300 }], {});
		expect(defs[0].size).toBe(300);
	});

	test('omits cell when the column has no custom renderer', () => {
		const defs = buildColumnDefs([{ id: 'name', accessorKey: 'name' }], {});
		expect(Object.prototype.hasOwnProperty.call(defs[0], 'cell')).toBe(false);
	});

	test('keeps an explicit cell renderer', () => {
		const fn = () => 'x';
		const defs = buildColumnDefs([{ id: 'name', accessorKey: 'name', cell: fn }], {});
		expect(defs[0].cell).toBe(fn);
	});
});

describe('userColumnIds', () => {
	test('returns only non-special ids', () => {
		const defs = buildColumnDefs(cols, { selectable: true, expandable: true });
		expect(userColumnIds(defs)).toEqual(['name', 'status']);
	});
});

describe('orderWithSpecialsFirst', () => {
	test('returns [] for empty/nullish user order (no stored prefs)', () => {
		expect(orderWithSpecialsFirst([], ['__select__'])).toEqual([]);
		expect(orderWithSpecialsFirst(undefined, ['__select__'])).toEqual([]);
	});
	test('prepends special ids before a non-empty user order', () => {
		expect(orderWithSpecialsFirst(['name', 'status'], ['__select__', '__expand__']))
			.toEqual(['__select__', '__expand__', 'name', 'status']);
	});
	test('with no specials, returns the user order unchanged', () => {
		expect(orderWithSpecialsFirst(['name', 'status'], [])).toEqual(['name', 'status']);
	});
});

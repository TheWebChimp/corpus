import { describe, test, expect } from 'vitest';
import { serializePrefs, deserializePrefs, PREFS_VERSION } from '../lib/prefs.js';

const valid = ['name', 'status', 'owner'];

describe('serializePrefs', () => {
	test('embeds the version', () => {
		const raw = serializePrefs({ columnOrder: ['name'], columnVisibility: {}, columnSizing: {}, density: 'normal', pageSize: 25 });
		expect(JSON.parse(raw).v).toBe(PREFS_VERSION);
		expect(JSON.parse(raw).pageSize).toBe(25);
	});
});

describe('deserializePrefs', () => {
	test('round-trips a valid blob', () => {
		const raw = serializePrefs({ columnOrder: ['status', 'name'], columnVisibility: { owner: false }, columnSizing: { name: 200 }, density: 'compact', pageSize: 50 });
		expect(deserializePrefs(raw, valid)).toEqual({
			columnOrder: ['status', 'name'],
			columnVisibility: { owner: false },
			columnSizing: { name: 200 },
			density: 'compact',
			pageSize: 50,
		});
	});

	test('returns {} on corrupt JSON', () => {
		expect(deserializePrefs('{not json', valid)).toEqual({});
	});

	test('returns {} on null/undefined', () => {
		expect(deserializePrefs(null, valid)).toEqual({});
		expect(deserializePrefs(undefined, valid)).toEqual({});
	});

	test('returns {} on version mismatch', () => {
		const raw = JSON.stringify({ v: 999, pageSize: 10 });
		expect(deserializePrefs(raw, valid)).toEqual({});
	});

	test('filters stale column ids out of order/visibility/sizing', () => {
		const raw = serializePrefs({ columnOrder: ['name', 'ghost'], columnVisibility: { ghost: false, status: false }, columnSizing: { ghost: 100, name: 150 }, density: 'normal', pageSize: 10 });
		const out = deserializePrefs(raw, valid);
		expect(out.columnOrder).toEqual(['name']);
		expect(out.columnVisibility).toEqual({ status: false });
		expect(out.columnSizing).toEqual({ name: 150 });
	});

	test('drops an invalid density value', () => {
		const raw = JSON.stringify({ v: PREFS_VERSION, density: 'huge' });
		expect(deserializePrefs(raw, valid).density).toBeUndefined();
	});

	test('drops a non-numeric pageSize', () => {
		const raw = JSON.stringify({ v: PREFS_VERSION, pageSize: 'lots' });
		expect(deserializePrefs(raw, valid).pageSize).toBeUndefined();
	});
});

import { describe, test, expect } from 'vitest';
import { getPageNumbers, clampPageInput, getShowingRange } from '../lib/pagination-utils.js';

describe('getPageNumbers', () => {
	test('lists all pages when count <= 7', () => {
		expect(getPageNumbers(5, 0)).toEqual([1, 2, 3, 4, 5]);
	});
	test('adds trailing ellipsis near the start', () => {
		expect(getPageNumbers(13, 0)).toEqual([1, 2, '...', 13]);
	});
	test('adds both ellipses in the middle', () => {
		expect(getPageNumbers(13, 6)).toEqual([1, '...', 6, 7, 8, '...', 13]);
	});
	test('adds leading ellipsis near the end', () => {
		expect(getPageNumbers(13, 12)).toEqual([1, '...', 12, 13]);
	});
	test('returns empty for zero pages', () => {
		expect(getPageNumbers(0, 0)).toEqual([]);
	});
});

describe('clampPageInput', () => {
	test('parses a valid 1-based page to 0-based index', () => {
		expect(clampPageInput('3', 10)).toBe(2);
	});
	test('clamps above range to last page', () => {
		expect(clampPageInput('999', 10)).toBe(9);
	});
	test('clamps below 1 to first page', () => {
		expect(clampPageInput('0', 10)).toBe(0);
		expect(clampPageInput('-5', 10)).toBe(0);
	});
	test('returns null for non-integers', () => {
		expect(clampPageInput('abc', 10)).toBeNull();
		expect(clampPageInput('', 10)).toBeNull();
		expect(clampPageInput('2.5', 10)).toBeNull();
	});
});

describe('getShowingRange', () => {
	test('first page', () => {
		expect(getShowingRange(0, 25, 128)).toEqual({ from: 1, to: 25 });
	});
	test('last partial page', () => {
		expect(getShowingRange(5, 25, 128)).toEqual({ from: 126, to: 128 });
	});
	test('empty', () => {
		expect(getShowingRange(0, 25, 0)).toEqual({ from: 0, to: 0 });
	});
});
